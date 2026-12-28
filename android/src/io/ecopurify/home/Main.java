package io.ecopurify.home;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.Toast;

/** The customers' app. The screens come from dashboard.ecopurify.io, so changes there need no new APK. */
public class Main extends Activity {
    static final String HOME = "https://dashboard.ecopurify.io/";
    WebView web; static long gone; static boolean clean;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        final FrameLayout box = new FrameLayout(this);
        box.setBackgroundColor(0xffffffff);
        box.addView(web);
        setContentView(box);
        // keeps everything clear of the status bar, the 3 buttons or the swipe bar, the camera hole and the keyboard
        if (Build.VERSION.SDK_INT >= 30) box.setOnApplyWindowInsetsListener((v, in) -> {
            android.graphics.Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return WindowInsets.CONSUMED;
        });
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setAllowContentAccess(false);
        web.addJavascriptInterface(new Bridge(), "EcoHome");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return leave(r.getUrl()); }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                box.removeView(v); v.destroy(); web = null;
                long now = System.currentTimeMillis(); boolean again = now - gone < 60000; gone = now;
                if (again) { Toast.makeText(Main.this, "The page could not open. Update \"Android System WebView\" in Play Store, then try again.", Toast.LENGTH_LONG).show(); finish(); }
                else { clean = true; recreate(); }
                return true;
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) { if (r.isForMainFrame()) offline(); }
        });
        if (b == null || clean || web.restoreState(b) == null) web.loadUrl(HOME);
        clean = false;
        try { Remind.schedule(this); } catch (RuntimeException e) { android.util.Log.w("EcoHome", "reminders are off", e); }
    }

    /** Only our own page runs inside the app. Calls, WhatsApp and other links open in their own apps. */
    boolean leave(Uri u) {
        if (u.toString().startsWith(HOME) && !String.valueOf(u.getPath()).endsWith(".apk")) return false;
        String s = String.valueOf(u.getScheme());
        if (!s.equals("tel") && !s.equals("https")) return true;
        try { startActivity(new Intent(s.equals("tel") ? Intent.ACTION_DIAL : Intent.ACTION_VIEW, u)); }
        catch (ActivityNotFoundException e) { Toast.makeText(this, "No app on this phone can open that", Toast.LENGTH_SHORT).show(); }
        return true;
    }
    void offline() {
        web.loadDataWithBaseURL(null, "<meta name=viewport content='width=device-width'><body style='font:17px sans-serif;text-align:center;padding:35% 24px;color:#0d1d3c'><b>No connection</b><p>Check your internet, then try again.</p><a style='display:inline-block;background:#0049ac;color:#fff;padding:14px 28px;border-radius:12px;text-decoration:none' href='" + HOME + "'>Try again</a>", "text/html", "utf-8", null);
    }
    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); if (web != null) web.saveState(b); }
    @Override public void onBackPressed() { if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed(); }

    class Bridge {
        /** The due date of each unit's filters. An empty list after logging out. */
        @JavascriptInterface public void remind(String list) {
            Remind.prefs(Main.this).edit().putString("list", list).apply();
            if (list.length() > 2) runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != 0 && !Remind.prefs(Main.this).getBoolean("asked", false)) {
                    Remind.prefs(Main.this).edit().putBoolean("asked", true).apply();
                    requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 1);
                }
            });
        }
    }
}
