package io.ecopurify.home;

import android.app.*;
import android.app.job.*;
import android.content.*;
import android.os.Build;
import org.json.*;

/** Looks a few times a day at the saved due dates. Reminds once a week before the filters are due and once when they are due. Needs no internet. */
public class Remind extends JobService {
    static final long DAY = 86400000L;
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("remind", MODE_PRIVATE); }
    static void schedule(Context c) {
        JobScheduler js = (JobScheduler) c.getSystemService(JOB_SCHEDULER_SERVICE);
        if (js.getPendingJob(1) == null) js.schedule(new JobInfo.Builder(1, new ComponentName(c, Remind.class)).setPeriodic(6 * 3600000L).setPersisted(true).build());
    }
    /** Which reminder is needed now: 0 none, 1 due within a week, 2 due. */
    static int stage(long due, long now) { return now >= due ? 2 : now >= due - 7 * DAY ? 1 : 0; }

    @Override public boolean onStartJob(JobParameters p) {
        try { look(); } catch (Exception e) { android.util.Log.w("EcoHome", "reminder not checked"); }
        return false;
    }
    @Override public boolean onStopJob(JobParameters p) { return false; }

    void look() throws JSONException {
        int hour = java.util.Calendar.getInstance().get(java.util.Calendar.HOUR_OF_DAY);
        if (hour < 9 || hour > 20) return; // never at night
        SharedPreferences s = prefs(this); JSONArray a = new JSONArray(s.getString("list", "[]"));
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.getJSONObject(i); long due = o.getLong("due"); int st = stage(due, System.currentTimeMillis());
            String done = "done_" + o.getString("id"), key = due + ":" + st;
            if (st == 0 || key.equals(s.getString(done, ""))) continue;
            show(o.getString("text"), st == 2 ? "Open the app to book a visit." : "In about a week. Open the app to book a visit.", i + 1);
            s.edit().putString(done, key).apply();
        }
    }
    void show(String title, String text, int id) {
        NotificationManager m = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) m.createNotificationChannel(new NotificationChannel("care", "Filter reminders", NotificationManager.IMPORTANCE_DEFAULT));
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, "care") : new Notification.Builder(this);
        m.notify(id, b.setSmallIcon(R.drawable.drop).setColor(0xff0049ac).setContentTitle(title).setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text)).setAutoCancel(true)
            .setContentIntent(PendingIntent.getActivity(this, 0, new Intent(this, Main.class), PendingIntent.FLAG_IMMUTABLE)).build());
    }
}
