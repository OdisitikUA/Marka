package app.marka.travel;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.os.IBinder;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;

/**
 * Records the way in Explore, also with the screen off. It runs only after the person taps "Start recording",
 * shows a notification all the time, and writes points to a private file. The app picks them up from there
 * (MarkaPlugin.trackPull). Nothing is sent anywhere.
 */
public class TrackService extends Service implements LocationListener {

    static final String STOP = "app.marka.travel.TRACK_STOP";
    private static final String CHANNEL = "explore";
    private static final Object LOCK = new Object();
    private static final long MAX_BYTES = 20_000_000;
    static volatile boolean running = false;
    private LocationManager manager;

    /** True from "Start recording" until "Stop", even if the system has closed the service in between. */
    static boolean wanted(Context c) {
        return WidgetData.prefs(c).getBoolean("track", false);
    }

    static void want(Context c, boolean on) {
        WidgetData.prefs(c).edit().putBoolean("track", on).commit();
    }

    private static File file(Context c) {
        return new File(c.getFilesDir(), "track.csv");
    }

    /** Returns all new points, one per line: longitude, latitude, time, accuracy. The file is emptied. */
    static String take(Context c) {
        synchronized (LOCK) {
            File f = file(c);
            if (!f.exists()) return "";
            try (FileInputStream in = new FileInputStream(f)) {
                byte[] b = new byte[(int) f.length()];
                int n = 0;
                for (int k; n < b.length && (k = in.read(b, n, b.length - n)) > 0; ) n += k;
                String s = new String(b, 0, n, StandardCharsets.UTF_8);
                f.delete();
                return s;
            } catch (Exception e) {
                return "";
            }
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && STOP.equals(intent.getAction())) {
            want(this, false);
            finish();
            return START_NOT_STICKY;
        }
        try {
            Notification n = notification();
            if (Build.VERSION.SDK_INT >= 29) startForeground(7, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
            else startForeground(7, n);
            if (!wanted(this)) {
                finish();
                return START_NOT_STICKY;
            }
            if (!running) listen();
            running = true;
            return START_STICKY;
        } catch (Exception e) {
            // Android does not allow a restart from the background: recording goes on when the app is opened again.
            finish();
            return START_NOT_STICKY;
        }
    }

    private void listen() {
        boolean ok = checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
            || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
        if (!ok) throw new SecurityException("no location permission");
        manager = (LocationManager) getSystemService(LOCATION_SERVICE);
        List<String> all = manager.getAllProviders();
        String best = Build.VERSION.SDK_INT >= 31 && all.contains(LocationManager.FUSED_PROVIDER) ? LocationManager.FUSED_PROVIDER : null;
        if (best != null) {
            manager.requestLocationUpdates(best, 5000, 8, this);
            if (all.contains(LocationManager.GPS_PROVIDER)) manager.requestLocationUpdates(LocationManager.GPS_PROVIDER, 5000, 8, this);
        } else {
            for (String p : new String[] { LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER }) {
                if (all.contains(p)) manager.requestLocationUpdates(p, 5000, 8, this);
            }
        }
    }

    @Override
    public void onLocationChanged(Location l) {
        if (l.hasAccuracy() && l.getAccuracy() > 65) return;
        String row = String.format(Locale.US, "%.6f,%.6f,%d,%.0f\n", l.getLongitude(), l.getLatitude(), l.getTime(), l.hasAccuracy() ? l.getAccuracy() : 0f);
        synchronized (LOCK) {
            File f = file(this);
            if (f.length() > MAX_BYTES) return;
            try (FileOutputStream o = new FileOutputStream(f, true)) {
                o.write(row.getBytes(StandardCharsets.UTF_8));
            } catch (Exception ignored) {
                // The disk is full: this point is lost, the next one may fit.
            }
        }
    }

    // Older Android versions call these; without them they crash.
    @Override
    public void onStatusChanged(String provider, int status, Bundle extras) {}

    @Override
    public void onProviderEnabled(String provider) {}

    @Override
    public void onProviderDisabled(String provider) {}

    private Notification notification() {
        String title = WidgetData.prefs(this).getString("trackTitle", "Maptale");
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Maptale", NotificationManager.IMPORTANCE_LOW);
            ch.setShowBadge(false);
            getSystemService(NotificationManager.class).createNotificationChannel(ch);
        }
        PendingIntent open = PendingIntent.getActivity(this, 1, new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent stop = PendingIntent.getService(this, 2, new Intent(this, TrackService.class).setAction(STOP), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CHANNEL) : new Notification.Builder(this);
        b.setSmallIcon(R.drawable.ic_track)
            .setContentTitle(title)
            .setContentText(WidgetData.prefs(this).getString("trackText", ""))
            .setContentIntent(open)
            .setOngoing(true)
            .addAction(new Notification.Action.Builder(null, WidgetData.prefs(this).getString("trackStop", "Stop"), stop).build());
        if (Build.VERSION.SDK_INT >= 31) b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        return b.build();
    }

    @SuppressWarnings("deprecation")
    private void finish() {
        if (manager != null) manager.removeUpdates(this);
        manager = null;
        running = false;
        stopForeground(true);
        stopSelf();
    }

    @Override
    public void onDestroy() {
        if (manager != null) manager.removeUpdates(this);
        manager = null;
        running = false;
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
