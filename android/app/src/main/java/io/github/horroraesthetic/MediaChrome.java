package io.github.horroraesthetic;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebView;

/** Give only the account messenger microphone access and use the system document picker. */
final class MediaChrome extends WebChromeClient {
    static final int RECORD = 3105, IMAGE = 3106;
    private static final String SITE = "horroraesthetic.github.io";
    private final Activity activity;
    private final WebView web;
    private PermissionRequest pending;
    private ValueCallback<Uri[]> picker;
    private String source;

    MediaChrome(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
    }

    private static boolean trusted(Uri uri) {
        return uri != null && "https".equals(uri.getScheme()) && SITE.equals(uri.getHost())
                && (uri.getPort() == -1 || uri.getPort() == 443);
    }

    private boolean allowedPage(boolean microphone) {
        String url = web.getUrl();
        if (url == null) return false;
        Uri uri = Uri.parse(url);
        if (!trusted(uri)) return false;
        String path = uri.getPath();
        boolean account = "/horror-aesthetic/account/".equals(path)
                || "/horror-aesthetic/account/index.html".equals(path);
        if (microphone) return account && "1".equals(uri.getQueryParameter("messages"));
        return account || "/horror-aesthetic/profiles/".equals(path)
                || "/horror-aesthetic/profiles/index.html".equals(path);
    }

    @Override public void onPermissionRequest(PermissionRequest request) {
        String[] resources = request.getResources();
        if (pending != null || !trusted(request.getOrigin()) || !allowedPage(true)
                || resources.length != 1 || !PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resources[0])) {
            request.deny();
            return;
        }
        pending = request;
        if (activity.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            permissionResult();
        } else {
            activity.requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, RECORD);
        }
    }

    void permissionResult() {
        PermissionRequest request = pending;
        pending = null;
        if (request == null) return;
        if (allowedPage(true) && activity.checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                == PackageManager.PERMISSION_GRANTED) {
            request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
        } else request.deny();
    }

    @Override public void onPermissionRequestCanceled(PermissionRequest request) {
        if (pending == request) pending = null;
    }

    @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> result,
                                                FileChooserParams params) {
        if (!allowedPage(false) || picker != null) return false;
        picker = result;
        source = view.getUrl();
        Intent choose = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE).setType("image/*")
                .putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"image/jpeg","image/png","image/webp"});
        try {
            activity.startActivityForResult(choose, IMAGE);
        } catch (android.content.ActivityNotFoundException ex) {
            finishPick(null);
        }
        return true;
    }

    void finishPick(Uri uri) {
        ValueCallback<Uri[]> result = picker;
        picker = null;
        if (result == null) return;
        Uri[] images = null;
        if (uri != null && "content".equals(uri.getScheme()) && allowedPage(false)
                && source != null && source.equals(web.getUrl())) {
            try {
                String type = activity.getContentResolver().getType(uri);
                if ("image/jpeg".equals(type) || "image/png".equals(type) || "image/webp".equals(type))
                    images = new Uri[]{uri};
            } catch (SecurityException ignored) { }
        }
        source = null;
        result.onReceiveValue(images);
    }

    void close() {
        finishPick(null);
        if (pending != null) pending.deny();
        pending = null;
    }
}
