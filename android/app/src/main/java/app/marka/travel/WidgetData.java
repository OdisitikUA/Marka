package app.marka.travel;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import java.io.File;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Data shared by all widgets. The app prepares every text in the chosen language. */
final class WidgetData {

    private WidgetData() {}

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("marka_widgets", Context.MODE_PRIVATE);
    }

    static File dir(Context c) {
        File d = new File(c.getFilesDir(), "widgets");
        d.mkdirs();
        return d;
    }

    static JSONObject data(Context c) {
        try {
            return new JSONObject(prefs(c).getString("data", "{}"));
        } catch (JSONException e) {
            return new JSONObject();
        }
    }

    static JSONArray photos(Context c) {
        try {
            return new JSONArray(prefs(c).getString("photos", "[]"));
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    static JSONArray countries(Context c) {
        JSONArray a = data(c).optJSONArray("countries");
        return a == null ? new JSONArray() : a;
    }

    static JSONObject country(Context c, String code) {
        JSONArray a = countries(c);
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i);
            if (o != null && o.optString("c").equals(code)) return o;
        }
        return null;
    }

    /** Opens the app, optionally on a country or a place. */
    static PendingIntent open(Context c, int request, String key, String value) {
        Intent i = new Intent(c, MainActivity.class).setAction("app.marka.OPEN" + request);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if (key != null) i.putExtra(key, value);
        return PendingIntent.getActivity(c, request, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void updateAll(Context c) {
        update(c, MapWidget.class);
        update(c, CountryWidget.class);
        update(c, PhotoWidget.class);
    }

    private static void update(Context c, Class<? extends AppWidgetProvider> cls) {
        int[] ids = AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, cls));
        if (ids.length == 0) return;
        c.sendBroadcast(new Intent(c, cls).setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE).putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids));
    }
}
