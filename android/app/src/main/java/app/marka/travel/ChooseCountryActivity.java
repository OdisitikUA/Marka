package app.marka.travel;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.Intent;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextWatcher;
import android.widget.ArrayAdapter;
import android.widget.EditText;
import android.widget.ListView;
import android.widget.TextView;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/** Shown when a country widget is added from the launcher. */
public class ChooseCountryActivity extends Activity {

    private static final class Item {

        final String code;
        final String text;

        Item(String code, String text) {
            this.code = code;
            this.text = text;
        }

        @Override
        public String toString() {
            return text;
        }
    }

    private final List<Item> all = new ArrayList<>();
    private ArrayAdapter<Item> adapter;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        setResult(RESULT_CANCELED);
        final int id = getIntent().getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
        if (id == AppWidgetManager.INVALID_APPWIDGET_ID) {
            finish();
            return;
        }
        setContentView(R.layout.choose_country);
        JSONArray a = WidgetData.countries(this);
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i);
            if (o != null) all.add(new Item(o.optString("c"), o.optString("f") + "  " + o.optString("n")));
        }
        ListView list = findViewById(R.id.list);
        TextView empty = findViewById(R.id.empty);
        list.setEmptyView(empty);
        if (all.isEmpty()) empty.setText(R.string.widget_open_first);
        adapter = new ArrayAdapter<>(this, R.layout.choose_country_row, new ArrayList<>(all));
        list.setAdapter(adapter);
        list.setOnItemClickListener((parent, view, position, rowId) -> {
            Item it = adapter.getItem(position);
            if (it == null) return;
            CountryWidget.choose(this, id, it.code);
            setResult(RESULT_OK, new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id));
            finish();
        });
        EditText find = findViewById(R.id.find);
        find.addTextChangedListener(new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int a, int b, int c) {}

            @Override
            public void onTextChanged(CharSequence s, int a, int b, int c) {}

            @Override
            public void afterTextChanged(Editable s) {
                String q = s.toString().trim().toLowerCase();
                List<Item> hit = new ArrayList<>();
                for (Item it : all) if (it.text.toLowerCase().contains(q)) hit.add(it);
                adapter.clear();
                adapter.addAll(hit);
            }
        });
    }
}
