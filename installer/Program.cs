using System;
using System.Collections;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Net;
using Microsoft.Win32;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Web.Script.Serialization;

internal sealed class SetupWindow : Form
{
    private const string ReleaseApi = "https://api.github.com/repos/tombr4ider2201-bot/APLIKACJA-KOLO/releases/latest";
    private const string WebViewBootstrapper = "https://go.microsoft.com/fwlink/p/?LinkId=2124703";
    private const string WebViewStandaloneX64 = "https://go.microsoft.com/fwlink/p/?LinkId=2124701";
    private readonly Label status = new Label();
    private readonly ProgressBar progress = new ProgressBar();
    private readonly string installDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "Oslo Roleplay");
    private bool started;

    public SetupWindow()
    {
        Text = "Instalator Skrzyneczkowo";
        Width = 560; Height = 230; MinimumSize = new System.Drawing.Size(560, 230);
        StartPosition = FormStartPosition.CenterScreen;
        FormBorderStyle = FormBorderStyle.FixedDialog;
        MaximizeBox = false; MinimizeBox = false;
        BackColor = System.Drawing.Color.FromArgb(8, 20, 32);
        ForeColor = System.Drawing.Color.White;
        var title = new Label { Text = "SKRZYNECZKOWO", Left = 28, Top = 24, Width = 480, Height = 34, Font = new System.Drawing.Font("Segoe UI", 19, System.Drawing.FontStyle.Bold), ForeColor = System.Drawing.Color.FromArgb(220, 246, 255) };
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

                if (!IsWebView2RuntimeInstalled())
                {
                    await InstallWebView2(client, temp, runtimePath);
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
            MessageBox.Show(this, ex.Message + Environment.NewLine + Environment.NewLine + "Sprawdź połączenie z internetem i uruchom instalator ponownie.", "Instalator Skrzyneczkowo", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }

    private async Task InstallWebView2(WebClient client, string temp, string bootstrapperPath)
    {
        Exception bootstrapperError = null;
        SetStatus("Instaluję wymagany składnik Microsoft WebView2...");
        try
        {
            await client.DownloadFileTaskAsync(new Uri(WebViewBootstrapper), bootstrapperPath);
            int code = await RunWebViewInstaller(bootstrapperPath);
            if (await WaitForRuntimeDetection()) return;
            bootstrapperError = new Exception("Instalator internetowy zakończył pracę kodem " + code + ", ale runtime nie został wykryty.");
        }
        catch (Exception ex)
        {
            bootstrapperError = ex;
        }

        // The small bootstrapper must download the runtime during installation. On
        // networks that block that download, retry with Microsoft's full installer.
        try
        {
            SetStatus("Ponawiam instalację pełnym pakietem Microsoft WebView2...");
            string standalonePath = Path.Combine(temp, "MicrosoftEdgeWebView2RuntimeInstallerX64.exe");
            await client.DownloadFileTaskAsync(new Uri(WebViewStandaloneX64), standalonePath);
            int code = await RunWebViewInstaller(standalonePath);
            if (await WaitForRuntimeDetection()) return;
            throw new Exception("Pełny instalator zakończył pracę kodem " + code + ", ale runtime nie został wykryty.");
        }
        catch (Exception standaloneError)
        {
            throw new Exception(
                "Nie udało się zainstalować Microsoft WebView2. Instalator internetowy: " + bootstrapperError.Message +
                " Pełny instalator: " + standaloneError.Message +
                " Sprawdź, czy Windows jest aktualny i czy zapora nie blokuje pobierania z Microsoftu.");
        }
    }

    private static async Task<int> RunWebViewInstaller(string path)
    {
        using (var process = Process.Start(new ProcessStartInfo(path, "/silent /install") { UseShellExecute = false, CreateNoWindow = true }))
        {
            if (process == null) throw new Exception("Nie udało się uruchomić instalatora WebView2.");
            await Task.Run(() => process.WaitForExit());
            return process.ExitCode;
        }
    }

    private static async Task<bool> WaitForRuntimeDetection()
    {
        for (int attempt = 0; attempt < 10; attempt++)
        {
            if (IsWebView2RuntimeInstalled()) return true;
            await Task.Delay(1000);
        }
        return IsWebView2RuntimeInstalled();
    }

    private static bool IsWebView2RuntimeInstalled()
    {
        const string runtimeKey = @"SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}";
        try
        {
            foreach (RegistryView view in new[] { RegistryView.Registry64, RegistryView.Registry32 })
            {
                using (var machine = RegistryKey.OpenBaseKey(RegistryHive.LocalMachine, view))
                {
                    if (HasRuntimeVersion(machine, runtimeKey)) return true;
                }
            }
            using (var currentUser = RegistryKey.OpenBaseKey(RegistryHive.CurrentUser, RegistryView.Default))
            {
                if (HasRuntimeVersion(currentUser, runtimeKey)) return true;
            }
        }
        catch { }
        return false;
    }

    private static bool HasRuntimeVersion(RegistryKey root, string path)
    {
        using (var key = root.OpenSubKey(path))
        {
            if (key == null) return false;
            Version version;
            return Version.TryParse(Convert.ToString(key.GetValue("pv")), out version) && version > new Version(0, 0, 0, 0);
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
        string oldShortcutPath = Path.Combine(desktop, "OsloRoleplay.lnk");
        string shortcutPath = Path.Combine(desktop, "Skrzyneczkowo.lnk");
        try { if (File.Exists(oldShortcutPath)) File.Delete(oldShortcutPath); } catch { }
        Type shellType = Type.GetTypeFromProgID("WScript.Shell");
        if (shellType == null) throw new Exception("Nie można utworzyć skrótu na pulpicie.");
        dynamic shell = Activator.CreateInstance(shellType);
        dynamic shortcut = shell.CreateShortcut(shortcutPath);
        shortcut.TargetPath = target;
        shortcut.WorkingDirectory = installDir;
        shortcut.Description = "Skrzyneczkowo";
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
