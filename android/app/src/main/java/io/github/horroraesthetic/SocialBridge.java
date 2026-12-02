package io.github.horroraesthetic;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.webkit.WebView;

import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import org.json.JSONObject;

import java.util.Collections;

final class SocialBridge {
    static final int REQUEST_PERMISSION = 3104;
    private static final String ORIGIN = "https://horroraesthetic.github.io";
    private static final String OWNER = "[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}";
    private final Activity activity;
    private final WebView web;
    private String owner = "";
    private String consentOwner = "";
    private JavaScriptReplyProxy permissionsReply;

    SocialBridge(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(web, "HASocial", Collections.singleton(ORIGIN), (view,message,origin,mainFrame,reply) -> {
                String value = message.getData();
                if (mainFrame && ownedPage() && value != null && value.length() < 1024) receive(value, reply);
            });
        }
    }

    private boolean ownedPage() {
        String current = web.getUrl();
        if (current == null) return false;
        Uri uri = Uri.parse(current);
        if (!"https".equals(uri.getScheme()) || !"horroraesthetic.github.io".equals(uri.getHost())) return false;
        String path = uri.getPath();
        return "/horror-aesthetic/app/".equals(path) || "/horror-aesthetic/app/index.html".equals(path) ||
            "/horror-aesthetic/account/".equals(path) || "/horror-aesthetic/account/index.html".equals(path);
    }

    private void receive(String value, JavaScriptReplyProxy proxy) {
        try {
            JSONObject request = new JSONObject(value);
            String action = request.optString("action");
            switch (action) {
                case "sync":
                    String id = request.optString("owner");
                    if (!id.isEmpty() && !id.matches(OWNER)) return;
                    if (!id.equals(owner)) consentOwner = "";
                    owner = id;
                    SocialNotifications.matchOwner(activity, owner);
                    updateLanguage(request.optString("lang"));
                    reply(proxy, action, null, false);
                    break;
                case "status":
                    updateLanguage(request.optString("lang"));
                    reply(proxy, action, null, false);
                    break;
                case "enable":
                    if (owner.isEmpty()) { reply(proxy, action, "signin", false); return; }
                    consentOwner = owner;
                    if (Build.VERSION.SDK_INT >= 33 && activity.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                        permissionsReply = proxy;
                        activity.requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQUEST_PERMISSION);
                        return;
                    }
                    finishConsent(proxy);
                    break;
                case "pair":
                    String token = request.optString("token");
                    if (!consentOwner.equals(owner) || owner.isEmpty() || !owner.equals(request.optString("owner")) ||
                            !token.matches("[0-9a-f]{64}") || !SocialNotifications.allowed(activity)) {
                        reply(proxy, action, "pair", false);
                        return;
                    }
                    consentOwner = "";
                    SocialNotifications.pair(activity, owner, token);
                    reply(proxy, action, null, false);
                    break;
                case "disable":
                    consentOwner = "";
                    SocialNotifications.clear(activity);
                    reply(proxy, action, null, false);
                    break;
                case "settings":
                    Intent settings = Build.VERSION.SDK_INT >= 26 ? new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                            .putExtra(Settings.EXTRA_APP_PACKAGE, activity.getPackageName()) :
                            new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + activity.getPackageName()));
                    activity.startActivity(settings);
                    break;
                case "test":
                    if (!owner.isEmpty() && owner.equals(SocialNotifications.state(activity).optString("owner"))) {
                        SocialNotifications.test(activity);
                    }
                    break;
                default: break;
            }
        } catch (Exception error) {
            reply(proxy, "failure", "pair", false);
        }
    }

    private void updateLanguage(String lang) {
        if (("ru".equals(lang) || "en".equals(lang)) && !lang.equals(NightData.prefs(activity).getString("lang", ""))) {
            NightData.prefs(activity).edit().putString("lang", lang).apply();
            YokaiWidget.refresh(activity);
        }
    }

    void permissionResult() {
        JavaScriptReplyProxy proxy = permissionsReply;
        permissionsReply = null;
        if (proxy != null && ownedPage()) finishConsent(proxy);
    }

    private void finishConsent(JavaScriptReplyProxy proxy) {
        boolean granted = owner.equals(consentOwner) && !owner.isEmpty() && SocialNotifications.allowed(activity);
        if (!granted) consentOwner = "";
        reply(proxy, "enable", granted ? null : "permission", granted);
    }

    private void reply(JavaScriptReplyProxy proxy, String action, String error, boolean ready) {
        try {
            JSONObject state = SocialNotifications.state(activity);
            boolean paired = !owner.isEmpty() && owner.equals(state.optString("owner"));
            boolean renew = paired && System.currentTimeMillis() - state.optLong("pairedAt") > 70L * 24 * 60 * 60 * 1000;
            var response = new JSONObject().put("action", action).put("ready", ready)
                    .put("paired", paired).put("renew", renew).put("allowed", SocialNotifications.allowed(activity));
            if (error != null) response.put("error", error);
            proxy.postMessage(response.toString());
        } catch (Exception ignored) { }
    }
}
