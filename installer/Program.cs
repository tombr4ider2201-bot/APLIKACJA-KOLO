using System;
using System.Collections;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Web.Script.Serialization;

internal sealed class SetupWindow : Form
{
    private const string ReleaseApi = "https://api.github.com/repos/tombr4ider2201-bot/APLIKACJA-KOLO/releases/latest";
    private const string WebViewBootstrapper = "https://go.microsoft.com/fwlink/p/?LinkId=2124703";
    private readonly Label status = new Label();
    private readonly ProgressBar progress = new ProgressBar();
    private readonly string installDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "Oslo Roleplay");
    private bool started;

    public SetupWindow()
    {
        Text = "Instalator Oslo Roleplay";
        Width = 560; Height = 230; MinimumSize = new System.Drawing.Size(560, 230);
        StartPosition = FormStartPosition.CenterScreen;
        FormBorderStyle = FormBorderStyle.FixedDialog;
        MaximizeBox = false; MinimizeBox = false;
        BackColor = System.Drawing.Color.FromArgb(8, 20, 32);
        ForeColor = System.Drawing.Color.White;
        var title = new Label { Text = "OSLO ROLEPLAY", Left = 28, Top = 24, Width = 480, Height = 34, Font = new System.Drawing.Font("Segoe UI", 19, System.Drawing.FontStyle.Bold), ForeColor = System.Drawing.Color.FromArgb(220, 246, 255) };
        status.Left = 30; status.Top = 78; status.Width = 480; status.Height = 36; status.Font = new System.Drawing.Font("Segoe UI", 10);
        progress.Left = 30; progress.Top = 130; progress.Width = 480; progress.Height = 20; progress.Style = ProgressBarStyle.Marquee; progress.MarqueeAnimationSpeed = 24;
        Controls.Add(title); Controls.Add(status); Controls.Add(progress);
        Shown += async (s, e) => { if (!started) { started = true; await InstallAndLaunch(); } };
    }

    private async Task InstallAndLaunch()
    {
        try
        {
            ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12;
            SetStatus("Sprawdzam najnowszą wersję aplikacji...");
            using (var client = CreateClient())
            {
                string releaseText = await client.DownloadStringTaskAsync(new Uri(ReleaseApi));
                var release = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(releaseText);
                string tag = Convert.ToString(release["tag_name"]).TrimStart('v', 'V');
                var assets = release["assets"] as ArrayList;
                string contentUrl = FindAsset(assets, "content.zip");
                string launcherUrl = FindAsset(assets, "Oslo-Roleplay-App.zip");
                if (String.IsNullOrEmpty(contentUrl) || String.IsNullOrEmpty(launcherUrl)) throw new Exception("Nie znaleziono plików aplikacji w najnowszym wydaniu.");

                Directory.CreateDirectory(installDir);
                string temp = Path.Combine(Path.GetTempPath(), "OsloRoleplaySetup");
                Directory.CreateDirectory(temp);
                string zipPath = Path.Combine(temp, "content.zip");
                string appZipPath = Path.Combine(temp, "Oslo-Roleplay-App.zip");
                string appPath = Path.Combine(installDir, "Oslo-Roleplay-Kolo.exe");
                string runtimePath = Path.Combine(temp, "MicrosoftEdgeWebView2Setup.exe");

                SetStatus("Pobieram pliki aplikacji...");
                await client.DownloadFileTaskAsync(new Uri(contentUrl), zipPath);
                await client.DownloadFileTaskAsync(new Uri(launcherUrl), appZipPath);
                using (var appArchive = ZipFile.OpenRead(appZipPath)) ExtractApplication(appArchive, installDir);
                using (var archive = ZipFile.OpenRead(zipPath)) ExtractContent(archive, installDir);
                File.WriteAllText(Path.Combine(installDir, "content-version.txt"), tag);

                SetStatus("Instaluję wymagany składnik Microsoft WebView2...");
                await client.DownloadFileTaskAsync(new Uri(WebViewBootstrapper), runtimePath);
                using (var process = Process.Start(new ProcessStartInfo(runtimePath, "/silent /install") { UseShellExecute = true }))
                {
                    if (process == null) throw new Exception("Nie udało się uruchomić instalatora WebView2.");
                    await Task.Run(() => process.WaitForExit());
                    if (process.ExitCode != 0 && process.ExitCode != 3010) throw new Exception("Instalacja WebView2 zakończyła się błędem.");
                }

                SetStatus("Tworzę skrót na pulpicie...");
                CreateDesktopShortcut(appPath);
                SetStatus("Gotowe. Uruchamiam aplikację...");
                progress.Style = ProgressBarStyle.Continuous; progress.Value = 100;
                Process.Start(new ProcessStartInfo(appPath) { UseShellExecute = true });
                await Task.Delay(900);
                Close();
            }
        }
        catch (Exception ex)
        {
            progress.Style = ProgressBarStyle.Continuous; progress.Value = 0;
            SetStatus("Instalacja nie powiodła się.");
            MessageBox.Show(this, ex.Message + Environment.NewLine + Environment.NewLine + "Sprawdź połączenie z internetem i uruchom instalator ponownie.", "Instalator Oslo Roleplay", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }

    private static WebClient CreateClient()
    {
        var client = new WebClient();
        client.Headers[HttpRequestHeader.UserAgent] = "OsloRoleplaySetup/1.0";
        client.Headers[HttpRequestHeader.Accept] = "application/vnd.github+json";
        return client;
    }

    private static string FindAsset(ArrayList assets, string name)
    {
        if (assets == null) return null;
        foreach (var item in assets)
        {
            var asset = item as Dictionary<string, object>;
            if (asset != null && String.Equals(Convert.ToString(asset["name"]), name, StringComparison.OrdinalIgnoreCase))
                return Convert.ToString(asset["browser_download_url"]);
        }
        return null;
    }

    private static void ExtractApplication(ZipArchive archive, string destinationRoot)
    {
        string root = Path.GetFullPath(destinationRoot) + Path.DirectorySeparatorChar;
        foreach (var entry in archive.Entries)
        {
            string name = entry.FullName;
            if (name.Contains("..") || Path.IsPathRooted(name)) continue;
            string destination = Path.GetFullPath(Path.Combine(destinationRoot, name.Replace('/', Path.DirectorySeparatorChar)));
            if (!destination.StartsWith(root, StringComparison.OrdinalIgnoreCase)) continue;
            if (String.IsNullOrEmpty(entry.Name)) { Directory.CreateDirectory(destination); continue; }
            Directory.CreateDirectory(Path.GetDirectoryName(destination));
            using (var input = entry.Open())
            using (var output = File.Create(destination)) input.CopyTo(output);
        }
    }

    private static void ExtractContent(ZipArchive archive, string destinationRoot)
    {
        string root = Path.GetFullPath(destinationRoot) + Path.DirectorySeparatorChar;
        foreach (var entry in archive.Entries)
        {
            string name = entry.FullName.Replace('\\', '/');
            bool allowed = name == "menu_start.html" || name == "kolo_losujace_discord.html" || name == "org_oski.html" || name == "regulamin_crime.html" || name == "crime_GIF.gif" || name.StartsWith("kolo_karty/", StringComparison.Ordinal);
            if (!allowed || name.Contains("..")) continue;
            string destination = Path.GetFullPath(Path.Combine(destinationRoot, name.Replace('/', Path.DirectorySeparatorChar)));
            if (!destination.StartsWith(root, StringComparison.OrdinalIgnoreCase)) continue;
            if (String.IsNullOrEmpty(entry.Name)) { Directory.CreateDirectory(destination); continue; }
            Directory.CreateDirectory(Path.GetDirectoryName(destination));
            using (var input = entry.Open())
            using (var output = File.Create(destination)) input.CopyTo(output);
        }
    }

    private void CreateDesktopShortcut(string target)
    {
        string desktop = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
        string shortcutPath = Path.Combine(desktop, "OsloRoleplay.lnk");
        Type shellType = Type.GetTypeFromProgID("WScript.Shell");
        if (shellType == null) throw new Exception("Nie można utworzyć skrótu na pulpicie.");
        dynamic shell = Activator.CreateInstance(shellType);
        dynamic shortcut = shell.CreateShortcut(shortcutPath);
        shortcut.TargetPath = target;
        shortcut.WorkingDirectory = installDir;
        shortcut.Description = "Oslo Roleplay";
        shortcut.IconLocation = target + ",0";
        shortcut.Save();
    }

    private void SetStatus(string text)
    {
        if (InvokeRequired) { BeginInvoke(new Action<string>(SetStatus), text); return; }
        status.Text = text;
    }
}

internal static class Program
{
    [STAThread]
    private static void Main()
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new SetupWindow());
    }
}