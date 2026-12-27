package app.marka.travel;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONObject;

/** One country: visa rule, exchange rate and eSIM price. You can add as many as you like. */
public class CountryWidget extends AppWidgetProvider {

    static final String PINNED = "app.marka.travel.PINNED";

    @Override
    public void onReceive(Context c, Intent i) {
        if (PINNED.equals(i.getAction())) {
            int id = i.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
            String code = i.getStringExtra("code");
            if (id != AppWidgetManager.INVALID_APPWIDGET_ID && code != null) choose(c, id, code);
            return;
        }
        super.onReceive(c, i);
    }

    static void choose(Context c, int id, String code) {
        WidgetData.prefs(c).edit().putString("w" + id, code).commit();
        draw(c, AppWidgetManager.getInstance(c), id);
    }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) draw(c, m, id);
    }

    @Override
    public void onDeleted(Context c, int[] ids) {
        SharedPreferences.Editor e = WidgetData.prefs(c).edit();
        for (int id : ids) e.remove("w" + id);
        e.apply();
    }

    static void draw(Context c, AppWidgetManager m, int id) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_country);
        String code = WidgetData.prefs(c).getString("w" + id, "");
        JSONObject o = WidgetData.country(c, code);
        if (o == null) {
            v.setTextViewText(R.id.name, c.getString(R.string.widget_open_first));
            v.setOnClickPendingIntent(R.id.root, WidgetData.open(c, id, null, null));
        } else {
            int ink = colour(o.optString("vt"), Color.WHITE);
            v.setInt(R.id.back, "setColorFilter", colour(o.optString("vc"), 0xFF2B7F93));
            v.setTextViewText(R.id.flag, o.optString("f"));
            line(v, R.id.name, o.optString("n"), ink);
            line(v, R.id.visa, o.optString("v"), ink);
            line(v, R.id.money, o.optString("m"), ink);
            line(v, R.id.sim, o.optString("e"), ink);
            v.setOnClickPendingIntent(R.id.root, WidgetData.open(c, id, "country", code));
        }
        m.updateAppWidget(id, v);
    }

    private static void line(RemoteViews v, int id, String text, int ink) {
        v.setViewVisibility(id, text.isEmpty() ? View.GONE : View.VISIBLE);
        v.setTextViewText(id, text);
        v.setTextColor(id, ink);
    }

    private static int colour(String s, int other) {
        try {
            // "#fff" is valid in CSS but not on Android
            return Color.parseColor(s.length() == 4 ? "#" + s.charAt(1) + s.charAt(1) + s.charAt(2) + s.charAt(2) + s.charAt(3) + s.charAt(3) : s);
        } catch (IllegalArgumentException e) {
            return other;
        }
    }
}
