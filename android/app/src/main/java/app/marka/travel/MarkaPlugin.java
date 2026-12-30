package app.marka.travel;

import android.Manifest;
import android.app.Activity;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.util.Base64;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;
import org.json.JSONObject;

/** Bridge between the web part of the app (js/native.js) and Android widgets. */
@CapacitorPlugin(name = "Marka")
public class MarkaPlugin extends Plugin {

    /** Saves everything the widgets show and redraws them. */
    @PluginMethod
    public void sync(PluginCall call) {
        try {
            Context c = getContext();
            File dir = WidgetData.dir(c);
            WidgetData.prefs(c).edit().putString("data", call.getString("data", "{}")).commit();
            write(new File(dir, "map.png"), Base64.decode(call.getString("map", ""), Base64.DEFAULT));
            write(new File(dir, "been.png"), Base64.decode(call.getString("been", ""), Base64.DEFAULT));

            JSONArray in = new JSONArray(call.getString("photos", "[]"));
            JSONArray out = new JSONArray();
            for (int i = 0; i < in.length(); i++) {
                JSONObject p = in.getJSONObject(i);
                write(new File(dir, "photo" + i + ".jpg"), Base64.decode(p.getString("d"), Base64.DEFAULT));
                p.remove("d");
                out.put(p);
            }
            WidgetData.prefs(c).edit().putString("photos", out.toString()).commit();
            WidgetData.updateAll(c);
            call.resolve();
        } catch (Exception e) {
            call.reject("Widget data was not saved: " + e.getMessage(), e);
        }
    }

    /** Asks the launcher to put a widget on the home screen. Resolves {ok: false} if it cannot. */
    @PluginMethod
    public void pin(PluginCall call) {
        Context c = getContext();
        String kind = call.getString("kind", "map");
        String code = call.getString("code", "");
        boolean ok = false;
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        if (Build.VERSION.SDK_INT >= 26 && m.isRequestPinAppWidgetSupported()) {
            Class<?> cls = "country".equals(kind) ? CountryWidget.class : "photo".equals(kind) ? PhotoWidget.class : MapWidget.class;
            PendingIntent done = null;
            if (cls == CountryWidget.class && code != null && !code.isEmpty()) {
                // The launcher adds the new widget id to this intent, so it has to be mutable.
                Intent i = new Intent(c, CountryWidget.class).setAction(CountryWidget.PINNED).putExtra("code", code);
                int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
                done = PendingIntent.getBroadcast(c, code.hashCode(), i, flags);
            }
            ok = m.requestPinAppWidget(new ComponentName(c, cls), null, done);
        }
        JSObject r = new JSObject();
        r.put("ok", ok);
        call.resolve(r);
    }

    /** Tells the web part which country or place was tapped on a widget. */
    @PluginMethod
    public void launch(PluginCall call) {
        JSObject r = new JSObject();
        Activity a = getActivity();
        Intent i = a == null ? null : a.getIntent();
        if (i != null) {
            for (String k : new String[] { "country", "place" }) {
                String v = i.getStringExtra(k);
                if (v != null) {
                    r.put(k, v);
                    i.removeExtra(k);
                }
            }
        }
        call.resolve(r);
    }

    /** Opens the share dialog with the backup file. */
    @PluginMethod
    public void share(PluginCall call) {
        try {
            File dir = new File(getContext().getCacheDir(), "share");
            dir.mkdirs();
            File f = new File(dir, "maptale-backup.json");
            write(f, call.getString("data", "").getBytes(StandardCharsets.UTF_8));
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
            Intent send = new Intent(Intent.ACTION_SEND)
                .setType("application/json")
                .putExtra(Intent.EXTRA_STREAM, uri)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(Intent.createChooser(send, "maptale-backup.json"));
            call.resolve();
        } catch (Exception e) {
            call.reject("Backup was not shared: " + e.getMessage(), e);
        }
    }

    /** Opens the share dialog with a text, used for the friend code. */
    @PluginMethod
    public void shareText(PluginCall call) {
        Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, call.getString("text", ""));
        getActivity().startActivity(Intent.createChooser(send, "Maptale"));
        call.resolve();
    }

    /** Starts recording the way for Explore. The web part has asked for the location permission before this. */
    @PluginMethod
    public void trackStart(PluginCall call) {
        Context c = getContext();
        boolean ok = c.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
            || c.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
        if (!ok) {
            call.reject("No location permission");
            return;
        }
        // Without this permission recording still works, only the notification is hidden.
        if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED && getActivity() != null) {
            getActivity().requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, 71);
        }
        WidgetData.prefs(c).edit()
            .putString("trackTitle", call.getString("title", "Maptale"))
            .putString("trackText", call.getString("text", ""))
            .putString("trackStop", call.getString("stop", "Stop"))
            .commit();
        TrackService.want(c, true);
        try {
            ContextCompat.startForegroundService(c, new Intent(c, TrackService.class));
            call.resolve();
        } catch (Exception e) {
            TrackService.want(c, false);
            call.reject("Recording did not start: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void trackStop(PluginCall call) {
        TrackService.want(getContext(), false);
        getContext().stopService(new Intent(getContext(), TrackService.class));
        call.resolve();
    }

    /** Hands over the points recorded since the last call. */
    @PluginMethod
    public void trackPull(PluginCall call) {
        JSObject r = new JSObject();
        r.put("points", TrackService.take(getContext()));
        r.put("running", TrackService.running);
        r.put("wanted", TrackService.wanted(getContext()));
        call.resolve(r);
    }

    private static void write(File f, byte[] b) throws java.io.IOException {
        try (FileOutputStream o = new FileOutputStream(f)) {
            o.write(b);
        }
    }
}
