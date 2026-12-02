package io.github.horroraesthetic;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.SystemClock;
import android.util.AtomicFile;

import org.json.JSONArray;
import org.json.JSONObject;
import org.json.JSONTokener;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

final class SocialNotifications {
    private static final String CHANNEL = "account_activity";
    private static final String SITE = "https://horroraesthetic.github.io/horror-aesthetic/";
    private static final String CENTER = SITE + "account/?notifications=1&from=app";
    private static final int NOTICE_ID = 3105;
    private static final int JOB_ID = 3106;
    private static final int TEST_ID = 3107;
    private static final long INTERVAL = 15 * 60_000L;
    private static final long NEWS_INTERVAL = 3 * 60_000L;
    private static final ExecutorService EXECUTOR = Executors.newSingleThreadExecutor();
    private static long lastAttempt = -30_000L;

    private SocialNotifications() {}

    private static AtomicFile file(Context context) {
        return new AtomicFile(new File(context.getNoBackupFilesDir(), "social-notifications.json"));
    }

    static synchronized JSONObject state(Context context) {
        try {
            return new JSONObject(new String(file(context).readFully(), StandardCharsets.UTF_8));
        } catch (Exception ignored) {
            return new JSONObject();
        }
    }

    private static void write(Context context, JSONObject value) throws IOException {
        AtomicFile file = file(context);
        FileOutputStream out = file.startWrite();
        try {
            out.write(value.toString().getBytes(StandardCharsets.UTF_8));
            file.finishWrite(out);
        } catch (IOException error) {
            file.failWrite(out);
            throw error;
        }
    }

    static synchronized void pair(Context context, String owner, String token) throws Exception {
        JSONObject previous = state(context);
        String oldToken = previous.optString("token");
        JSONObject next = owner.equals(previous.optString("owner")) ? previous : new JSONObject();
        next.put("owner", owner).put("token", token).put("pairedAt", System.currentTimeMillis());
        write(context, next);
        configureChannel(context);
        schedule(context);
        if (!oldToken.equals(token)) revoke(oldToken);
        check(context, null, true);
    }

    static synchronized void clear(Context context) {
        String token = state(context).optString("token");
        file(context).delete();
        context.getSystemService(JobScheduler.class).cancel(JOB_ID);
        context.getSystemService(NotificationManager.class).cancel(NOTICE_ID);
        context.getSystemService(NotificationManager.class).cancel(TEST_ID);
        revoke(token);
    }

    static synchronized void matchOwner(Context context, String owner) {
        String linked = state(context).optString("owner");
        if (!linked.isEmpty() && !linked.equals(owner)) clear(context);
    }

    private static void revoke(String token) {
        if (!token.isEmpty()) EXECUTOR.execute(() -> {
            try {
                rpc("revoke_android_notifications", new JSONObject().put("device_token", token));
            } catch (Exception ignored) { }
        });
    }

    static void schedule(Context context) {
        var scheduler = context.getSystemService(JobScheduler.class);
        if (scheduler.getPendingJob(JOB_ID) != null) return;
        scheduler.schedule(new JobInfo.Builder(JOB_ID, new ComponentName(context, SocialNotificationJob.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).setPeriodic(INTERVAL).build());
    }

    static void check(Context context, Runnable finished, boolean force) {
        Context app = context.getApplicationContext();
        EXECUTOR.execute(() -> {
            try {
                long now = SystemClock.elapsedRealtime();
                if (force || now - lastAttempt >= 20_000L) {
                    lastAttempt = now;
                    poll(app);
                }
            } catch (Exception failure) {
                android.util.Log.d("SocialNotifications", "Notification check will retry");
            } finally {
                if (finished != null) finished.run();
            }
        });
    }

    private static void poll(Context context) throws Exception {
        JSONObject saved = state(context);
        String token = saved.optString("token");
        if (token.isEmpty() || !allowed(context)) return;
        Object since = saved.optString("cursor").isEmpty() ? JSONObject.NULL : saved.optString("cursor");
        Object feed = rpc("poll_android_notifications", new JSONObject().put("device_token", token).put("since_at", since));
        if (feed == JSONObject.NULL) {
            synchronized (SocialNotifications.class) {
                if (token.equals(state(context).optString("token"))) clear(context);
            }
            return;
        }
        JSONObject page = (JSONObject) feed;
        JSONObject newest = null;
        int count = 0;
        var old = strings(saved.optJSONArray("recent"));
        var recent = new LinkedHashSet<String>();
        JSONArray events = page.getJSONArray("events");
        for (int i = 0; i < events.length(); i++) {
            JSONObject row = events.getJSONObject(i);
            String eventId = row.getString("event_key") + "@" + row.getString("event_at");
            recent.add(eventId);
            if (!old.contains(eventId)) {
                if (newest == null) newest = row;
                count++;
            }
        }
        recent.addAll(old);
        saved.put("recent", new JSONArray(new ArrayList<>(recent).subList(0, Math.min(128, recent.size()))));
        saved.put("cursor", page.getString("checked_at"));
        int newsCount = 0;
        long now = System.currentTimeMillis();
        long previous = saved.optLong("newsCheckedAt");
        if (now < previous || now - previous >= NEWS_INTERVAL) {
            try {
                newsCount = updateNews(saved, page.optJSONArray("news_seen"));
                saved.put("newsCheckedAt", now);
            } catch (Exception ignored) { }
        }
        synchronized (SocialNotifications.class) {
            if (!token.equals(state(context).optString("token"))) return;
            write(context, saved);
            if (count + newsCount > 0) display(context, newest, count, newsCount);
        }
    }

    private static LinkedHashSet<String> strings(JSONArray rows) {
        var result = new LinkedHashSet<String>();
        if (rows != null) for (int i = 0; i < rows.length(); i++) result.add(rows.optString(i));
        return result;
    }

    private static int updateNews(JSONObject state, JSONArray seenRows) throws Exception {
        JSONObject updates = (JSONObject) request(SITE + "data/updates.json", null);
        JSONArray articles = updates.getJSONArray("news");
        var current = new LinkedHashSet<String>();
        var delivery = MessageDigest.getInstance("SHA-256");
        for (int i = 0; i < articles.length() && current.size() < 24; i++) {
            JSONObject article = articles.getJSONObject(i);
            String title = article.optString("en_t");
            if (title.isEmpty()) title = article.optString("ru_t");
            if (title.isEmpty() || !article.optString("d").matches("[0-9]{2}\\.[0-9]{2}\\.[0-9]{4}")) continue;
            byte[] fingerprint = delivery.digest((article.getString("d") + "\n" + title).getBytes(StandardCharsets.UTF_8));
            StringBuilder key = new StringBuilder("news:");
            for (int b = 0; b < 12; b++) {
                key.append(Character.forDigit((fingerprint[b] >>> 4) & 15, 16));
                key.append(Character.forDigit(fingerprint[b] & 15, 16));
            }
            current.add(key.toString());
        }
        JSONArray baseline = state.optJSONArray("news");
        state.put("news", new JSONArray(current));
        if (baseline == null) return 0;
        current.removeAll(strings(baseline));
        current.removeAll(strings(seenRows));
        return current.size();
    }

    private static void display(Context context, JSONObject event, int count, int news) {
        boolean ru = NightData.russian(context);
        String title = count + news > 1 ? (ru ? "Новые уведомления" : "New notifications") :
                news == 1 ? (ru ? "Новости HORROR AESTHETIC" : "HORROR AESTHETIC news") :
                switch (event.optString("kind")) {
                    case "message" -> ru ? "Новое сообщение" : "New message";
                    case "friend_request" -> ru ? "Заявка в друзья" : "Friend request";
                    case "friend_accepted" -> ru ? "Заявка принята" : "Friend request accepted";
                    case "follow" -> ru ? "Новый подписчик" : "New follower";
                    case "like" -> ru ? "Лайк профиля" : "Profile like";
                    case "test" -> ru ? "Проверка уведомлений" : "Notification test";
                    default -> ru ? "Новое уведомление" : "New notification";
                };
        String target = CENTER;
        if (count + news == 1 && event != null) {
            String peer = event.optString("conversation");
            switch (event.optString("kind")) {
                case "message":
                    if (peer.matches("[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}")) {
                        target = SITE + "account/?messages=1&from=app&peer=" + peer;
                    }
                    break;
                case "friend_request": target = SITE + "account/?connections=1&tab=incoming&from=app"; break;
                case "friend_accepted": target = SITE + "account/?connections=1&tab=friends&from=app"; break;
                default: break;
            }
        }
        var manager = context.getSystemService(NotificationManager.class);
        configureChannel(context);
        Intent open = new Intent(context, MainActivity.class).setData(Uri.parse(target))
                .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        int id = event != null && "test".equals(event.optString("kind")) ? TEST_ID : NOTICE_ID;
        var click = PendingIntent.getActivity(context, id, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder builder = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(context, CHANNEL) :
                new Notification.Builder(context).setPriority(Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_SOUND | Notification.DEFAULT_VIBRATE);
        manager.notify(id, builder.setSmallIcon(R.drawable.ic_night_notice).setColor(Color.rgb(174,24,52))
                .setContentTitle(title).setContentText(ru ? "Открыть в HORROR AESTHETIC" : "Open in HORROR AESTHETIC")
                .setVisibility(Notification.VISIBILITY_PRIVATE).setContentIntent(click).setAutoCancel(true).build());
    }

    static boolean allowed(Context context) {
        if (!NightReminder.allowed(context)) return false;
        if (Build.VERSION.SDK_INT < 26) return true;
        var channel = context.getSystemService(NotificationManager.class).getNotificationChannel(CHANNEL);
        return channel == null || channel.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    static void test(Context context) throws Exception {
        if (allowed(context)) display(context, new JSONObject().put("kind", "test"), 1, 0);
    }

    private static void configureChannel(Context context) {
        if (Build.VERSION.SDK_INT < 26) return;
        String title = NightData.russian(context) ? "Профиль и новости" : "Profile and news";
        var channel = new NotificationChannel(CHANNEL, title, NotificationManager.IMPORTANCE_HIGH);
        channel.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION),
                new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build());
        channel.enableVibration(true);
        channel.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);
        context.getSystemService(NotificationManager.class).createNotificationChannel(channel);
    }

    private static Object rpc(String method, JSONObject input) throws Exception {
        return request(BuildConfig.ACCOUNT_URL + "/rest/v1/rpc/" + method, input);
    }

    private static Object request(String target, JSONObject body) throws Exception {
        var connection = (HttpURLConnection) new URL(target).openConnection();
        connection.setInstanceFollowRedirects(false);
        connection.setConnectTimeout(6000);
        connection.setReadTimeout(6000);
        try {
            if (body != null) {
                connection.setRequestMethod("POST");
                connection.setRequestProperty("apikey", BuildConfig.ACCOUNT_PUBLIC_KEY);
                connection.setRequestProperty("Content-Type", "application/json");
                connection.setDoOutput(true);
                try (var out = connection.getOutputStream()) {
                    out.write(body.toString().getBytes(StandardCharsets.UTF_8));
                }
            }
            int code = connection.getResponseCode();
            if (code == 204) return JSONObject.NULL;
            if (code != 200) throw new IOException("Unexpected response code " + code);
            try (var in = connection.getInputStream(); var out = new ByteArrayOutputStream()) {
                byte[] buffer = new byte[4096];
                int size;
                while ((size = in.read(buffer)) != -1) {
                    out.write(buffer,0,size);
                    if (out.size() > 2_000_000) throw new IOException("Notification response too large");
                }
                return new JSONTokener(new String(out.toByteArray(), StandardCharsets.UTF_8)).nextValue();
            }
        } finally {
            connection.disconnect();
        }
    }
}
