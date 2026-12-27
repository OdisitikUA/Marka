package app.marka.travel;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.view.View;
import android.widget.RemoteViews;
import java.io.File;
import org.json.JSONArray;
import org.json.JSONObject;

/** A photo from one of your places. Android refreshes it about once an hour with the next photo. */
public class PhotoWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        JSONArray all = WidgetData.photos(c);
        for (int id : ids) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_photo);
            Bitmap b = null;
            JSONObject p = null;
            if (all.length() > 0) {
                int n = (int) ((System.currentTimeMillis() / 3600000L + id) % all.length());
                p = all.optJSONObject(n);
                b = BitmapFactory.decodeFile(new File(WidgetData.dir(c), "photo" + n + ".jpg").getPath());
            }
            if (b == null || p == null) {
                JSONObject ui = WidgetData.data(c).optJSONObject("ui");
                v.setTextViewText(R.id.title, ui == null ? c.getString(R.string.widget_open_first) : ui.optString("empty"));
                v.setViewVisibility(R.id.sub, View.GONE);
                v.setOnClickPendingIntent(R.id.root, WidgetData.open(c, id, null, null));
            } else {
                v.setImageViewBitmap(R.id.photo, b);
                v.setTextViewText(R.id.title, p.optString("t"));
                v.setTextViewText(R.id.sub, p.optString("s"));
                v.setViewVisibility(R.id.sub, p.optString("s").isEmpty() ? View.GONE : View.VISIBLE);
                v.setOnClickPendingIntent(R.id.root, WidgetData.open(c, id, "place", p.optString("id")));
            }
            m.updateAppWidget(id, v);
        }
    }
}
