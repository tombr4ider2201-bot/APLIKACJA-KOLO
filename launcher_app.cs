using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

class Oslo : Form
{
    const string ReleaseApi = "https://api.github.com/repos/tombr4ider2201-bot/APLIKACJA-KOLO/releases/latest";
    WebView2 view;
    string baseDir, wheelPath, webViewData;
    bool busy, updateBusy;

    public Oslo()
    {
        baseDir = AppDomain.CurrentDomain.BaseDirectory;
        wheelPath = Path.Combine(baseDir, "kolo_losujace_discord.html");
        webViewData = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "OsloRoleplayKolo", "WebViewData");
        Text = "Oslo Roleplay Launcher";
        Width = 1180;
        Height = 850;
        MinimumSize = new System.Drawing.Size(850, 650);
        StartPosition = FormStartPosition.CenterScreen;
        try { Icon = new System.Drawing.Icon(Path.Combine(baseDir, "Oslo-Crime.ico")); } catch { }
        view = new WebView2();
        view.Dock = DockStyle.Fill;
        view.DefaultBackgroundColor = System.Drawing.Color.FromArgb(7, 16, 26);
        Controls.Add(view);
        Shown += async (s, e) => await InitializeWebView();
    }

    async Task InitializeWebView()
    {
        try
        {
            Directory.CreateDirectory(webViewData);
            var environment = await CoreWebView2Environment.CreateAsync(null, webViewData);
            await view.EnsureCoreWebView2Async(environment);
            view.CoreWebView2.WebMessageReceived += async (s, e) => await HandleMessage(e.TryGetWebMessageAsString());
            view.Source = new Uri(Path.Combine(baseDir, "menu_start.html"));
        }
        catch (Exception ex)
        {
            MessageBox.Show(ex.Message, Text);
            Close();
        }
    }

    async Task HandleMessage(string message)
    {
        if (message == "exit")
        {
            Close();
            return;
        }
        if (message == "menu")
        {
            busy = false;
            updateBusy = false;
            view.CoreWebView2.Navigate(new Uri(Path.Combine(baseDir, "menu_start.html")).AbsoluteUri);
            return;
        }
        if (message.StartsWith("settings|"))
        {
            var values = message.Split('|');
            ApplyWindowMode(values.Length > 1 ? values[1] : "window");
            return;
        }
        if (message == "update")
        {
            if (!busy && !updateBusy) await CheckUpdatesFromMenu();
            return;
        }
        if (message.StartsWith("start|")) await StartWheel(message);
    }

    void ApplyWindowMode(string mode)
    {
        if (mode == "full")
        {
            WindowState = FormWindowState.Normal;
            FormBorderStyle = FormBorderStyle.None;
            Bounds = Screen.FromControl(this).Bounds;
        }
        else
        {
            WindowState = FormWindowState.Normal;
            FormBorderStyle = FormBorderStyle.Sizable;
            Width = 1400;
            Height = 920;
            CenterToScreen();
        }
    }

    async Task StartWheel(string message)
    {
        if (busy || updateBusy) return;
        busy = true;
        var values = message.Split('|');
        ApplyWindowMode(values.Length > 1 ? values[1] : "window");
        await SetProgress(15, "Uruchamiam launcher...");
        string finished = "Uruchamiam koło...";
        try
        {
            await SetProgress(32, "Sprawdzam dostępność aktualizacji...");
            bool changed = await UpdateContent();
            finished = changed ? "Aktualizacja pobrana. Uruchamiam koło..." : "Masz aktualną wersję. Uruchamiam koło...";
        }
        catch
        {
            finished = "Nie udało się pobrać aktualizacji. Uruchamiam obecną wersję.";
        }
        await SetProgress(92, finished);
        await RunScript("window.finishLoading && window.finishLoading('" + EscapeJs(finished) + "');");
        await Task.Delay(1100);
        view.CoreWebView2.Navigate(new Uri(wheelPath).AbsoluteUri);
    }

    async Task CheckUpdatesFromMenu()
    {
        updateBusy = true;
        await ShowUpdateMessage("Sprawdzam aktualizacje...");
        string message = null;
        try
        {
            bool changed = await UpdateContent();
            if (changed)
            {
                string url = new Uri(Path.Combine(baseDir, "menu_start.html")).AbsoluteUri + "?updated=1&t=" + DateTime.UtcNow.Ticks;
                view.CoreWebView2.Navigate(url);
            }
            else
            {
                message = "Masz aktualną wersję.";
            }
        }
        catch
        {
            message = "Nie udało się sprawdzić aktualizacji. Spróbuj ponownie.";
        }
        finally
        {
            updateBusy = false;
        }
        if (message != null) await ShowUpdateMessage(message);
    }

    async Task<bool> UpdateContent()
    {
        ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072;
        using (var client = new WebClient())
        {
            client.Headers[HttpRequestHeader.UserAgent] = "OsloRoleplayLauncher/1.0";
            client.Headers[HttpRequestHeader.Accept] = "application/vnd.github+json";
            string releaseText = await client.DownloadStringTaskAsync(new Uri(ReleaseApi));
            var manifest = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(releaseText);
            Version remoteVersion, localVersion;
            string tag = Convert.ToString(manifest["tag_name"]).TrimStart('v', 'V');
            if (!Version.TryParse(tag, out remoteVersion)) throw new Exception("Invalid update version");
            string versionFile = Path.Combine(baseDir, "content-version.txt");
            if (!Version.TryParse(File.Exists(versionFile) ? File.ReadAllText(versionFile) : "1.0.0", out localVersion)) localVersion = new Version(1, 0, 0);
            if (remoteVersion <= localVersion) return false;

            var assets = manifest["assets"] as System.Collections.ArrayList;
            string packageUrl = null;
            if (assets != null)
            {
                foreach (var item in assets)
                {
                    var asset = item as Dictionary<string, object>;
                    if (asset != null && String.Equals(Convert.ToString(asset["name"]), "content.zip", StringComparison.OrdinalIgnoreCase))
                    {
                        packageUrl = Convert.ToString(asset["browser_download_url"]);
                        break;
                    }
                }
            }
            Uri packageUri;
            if (!Uri.TryCreate(packageUrl, UriKind.Absolute, out packageUri)) throw new Exception("Release package not found");
            string zipPath = Path.Combine(Path.GetTempPath(), "OsloRoleplay-content.zip");
            await client.DownloadFileTaskAsync(packageUri, zipPath);
            using (var archive = ZipFile.OpenRead(zipPath))
            {
                foreach (var entry in archive.Entries)
                {
                    string name = entry.FullName.Replace('\\', '/');
                    if (name.Contains("..") || !(name == "kolo_losujace_discord.html" || name == "menu_start.html" || name == "org_oski.html" || name == "regulamin_crime.html" || name == "crime_GIF.gif" || name.StartsWith("kolo_karty/"))) continue;
                    string destination = Path.GetFullPath(Path.Combine(baseDir, name.Replace('/', Path.DirectorySeparatorChar)));
                    if (!destination.StartsWith(Path.GetFullPath(baseDir), StringComparison.OrdinalIgnoreCase)) continue;
                    if (String.IsNullOrEmpty(entry.Name))
                    {
                        Directory.CreateDirectory(destination);
                        continue;
                    }
                    Directory.CreateDirectory(Path.GetDirectoryName(destination));
                    using (var input = entry.Open())
                    using (var output = File.Create(destination)) input.CopyTo(output);
                }
            }
            File.WriteAllText(versionFile, remoteVersion.ToString());
            try { File.Delete(zipPath); } catch { }
            return true;
        }
    }

    async Task SetProgress(int percent, string message)
    {
        await RunScript("window.setProgress && window.setProgress(" + percent + ", '" + EscapeJs(message) + "');");
        await Task.Delay(300);
    }

    async Task ShowUpdateMessage(string message)
    {
        await RunScript("window.showUpdateMessage && window.showUpdateMessage('" + EscapeJs(message) + "');");
    }

    async Task RunScript(string script)
    {
        if (view.CoreWebView2 != null) await view.CoreWebView2.ExecuteScriptAsync(script);
    }

    static string EscapeJs(string value)
    {
        return value.Replace("\\", "\\\\").Replace("'", "\\'").Replace("\r", " ").Replace("\n", " ");
    }
}

static class Program
{
    [STAThread]
    static void Main()
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new Oslo());
    }
}

