package app.marka.travel;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.widget.RemoteViews;
import java.io.File;
import org.json.JSONObject;

/** World map with visited countries and their count. */
public class MapWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        JSONObject s = WidgetData.data(c).optJSONObject("stats");
        Bitmap map = BitmapFactory.decodeFile(new File(WidgetData.dir(c), "map.png").getPath());
        for (int id : ids) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_map);
            if (s != null) {
                v.setTextViewText(R.id.count, s.optString("n"));
                v.setTextViewText(R.id.label, s.optString("l"));
                v.setTextViewText(R.id.percent, s.optString("p"));
            }
            if (map != null) v.setImageViewBitmap(R.id.map, map);
            v.setOnClickPendingIntent(R.id.root, WidgetData.open(c, id, null, null));
            m.updateAppWidget(id, v);
        }
    }
}
