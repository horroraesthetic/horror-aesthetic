package io.github.horroraesthetic;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.ContentResolver;
import android.content.Context;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;

final class NoticeSound {
    private NoticeSound() {}

    static Uri uri(Context context) {
        return new Uri.Builder().scheme(ContentResolver.SCHEME_ANDROID_RESOURCE)
                .authority(context.getPackageName()).appendPath("raw").appendPath("j_horror_notice").build();
    }

    static boolean channelEnabled(Context context, String id, String previousId) {
        if (Build.VERSION.SDK_INT < 26) return true;
        var manager = context.getSystemService(NotificationManager.class);
        var channel = manager.getNotificationChannel(id);
        if (channel == null) channel = manager.getNotificationChannel(previousId);
        return channel == null || channel.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    static void configure(Context context, String id, String previousId, String name,
                          int importance, boolean vibrate, int visibility) {
        if (Build.VERSION.SDK_INT < 26) return;
        var manager = context.getSystemService(NotificationManager.class);
        if (manager.getNotificationChannel(id) != null) return;
        var previous = manager.getNotificationChannel(previousId);
        var channel = new NotificationChannel(id, name, previous == null ? importance : previous.getImportance());
        var attributes = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build();
        var sound = uri(context);
        if (previous != null) {
            var oldSound = previous.getSound();
            // Upgrade the old default tone and keep a user's custom tone or muted channel.
            if (oldSound == null || !RingtoneManager.isDefault(oldSound)) sound = oldSound;
            if (previous.getVibrationPattern() != null) channel.setVibrationPattern(previous.getVibrationPattern());
            vibrate = previous.shouldVibrate();
            visibility = previous.getLockscreenVisibility();
            channel.setShowBadge(previous.canShowBadge());
        }
        channel.setSound(sound, attributes);
        channel.enableVibration(vibrate);
        channel.setLockscreenVisibility(visibility);
        manager.createNotificationChannel(channel);
    }
}
