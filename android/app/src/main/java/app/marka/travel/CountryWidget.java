package app.marka.travel;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.view.View;
import android.widget.RemoteViews;
import java.io.IOException;
import java.io.InputStream;
import org.json.JSONObject;

/** One country over its landmark photo: visa rule, exchange rate and eSIM price. You can add as many as you like. */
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
            v.setTextViewText(R.id.flag, o.optString("f"));
            line(v, R.id.name, o.optString("n"));
            line(v, R.id.visa, o.optString("v"));
            line(v, R.id.money, o.optString("m"));
            line(v, R.id.sim, o.optString("e"));
            Bitmap photo = photo(c, code);
            if (photo != null) v.setImageViewBitmap(R.id.photo, photo);
            v.setOnClickPendingIntent(R.id.root, WidgetData.open(c, id, "country", code));
        }
        m.updateAppWidget(id, v);
    }

    private static void line(RemoteViews v, int id, String text) {
        v.setViewVisibility(id, text.isEmpty() ? View.GONE : View.VISIBLE);
        v.setTextViewText(id, text);
    }

    /** Landmark photo packed into the app by tools/photos.mjs. */
    private static Bitmap photo(Context c, String code) {
        BitmapFactory.Options small = new BitmapFactory.Options();
        small.inPreferredConfig = Bitmap.Config.RGB_565;
        try (InputStream in = c.getAssets().open("public/photos/" + code + ".webp")) {
            return BitmapFactory.decodeStream(in, null, small);
        } catch (IOException e) {
            return null;
        }
    }
}
