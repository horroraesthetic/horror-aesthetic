package io.github.horroraesthetic;

import android.app.job.JobParameters;
import android.app.job.JobService;
import android.os.Handler;
import android.os.Looper;

public final class SocialNotificationJob extends JobService {
    private final Handler main = new Handler(Looper.getMainLooper());
    private JobParameters active;

    @Override public boolean onStartJob(JobParameters params) {
        active = params;
        SocialNotifications.check(this, () -> main.post(() -> {
            if (active == params) {
                active = null;
                jobFinished(params, false);
            }
        }), false);
        return true;
    }

    @Override public boolean onStopJob(JobParameters params) {
        if (active == params) active = null;
        return true;
    }
}
