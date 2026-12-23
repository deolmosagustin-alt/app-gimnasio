package com.agustin.fitness;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONObject;

/**
 * El aspecto de un widget: el estilo (Discos o Esfera) y el fondo (negro o
 * traslúcido), con el widget de verdad dibujado en cada opción. La abre el
 * lanzador: desde Android 12, con "Configurar" al mantener apretado el widget
 * (al ponerlo no molesta); antes, al agregarlo.
 */
public class WidgetAjustesActivity extends Activity {
    private int id = AppWidgetManager.INVALID_APPWIDGET_ID;
    private String estilo;
    private boolean trasluz;
    private float d;
    private final FrameLayout[] marcos = new FrameLayout[2];
    private final ImageView[] fotos = new ImageView[2];
    private final TextView[] fondos = new TextView[2];
    private static final String[] ESTILOS = {WidgetDibujo.DISCOS, WidgetDibujo.ESFERA};

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        setResult(RESULT_CANCELED);
        if (getIntent() != null) id = getIntent().getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id);
        if (id == AppWidgetManager.INVALID_APPWIDGET_ID) { finish(); return; }
        d = getResources().getDisplayMetrics().density;
        estilo = b != null ? b.getString("estilo") : WidgetAjustes.estilo(this, id);
        trasluz = b != null ? b.getBoolean("trasluz") : WidgetAjustes.trasluz(this, id);

        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setPadding(px(20), px(28), px(20), px(28));
        col.addView(texto(getString(R.string.w_ajustes), 24, WidgetDibujo.CLARO, true));
        String[] nombres = {"Discos", "Esfera"};
        for (int i = 0; i < 2; i++) {
            final int k = i;
            col.addView(texto(nombres[i], 14, WidgetDibujo.SUAVE, false), margen(i == 0 ? 22 : 16, 8));
            marcos[i] = new FrameLayout(this);
            marcos[i].setPadding(px(14), px(16), px(14), px(16));
            marcos[i].setContentDescription("Estilo " + nombres[i]);
            fotos[i] = new ImageView(this);
            fotos[i].setAdjustViewBounds(true);
            marcos[i].addView(fotos[i], new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER));
            marcos[i].setOnClickListener(v -> { estilo = ESTILOS[k]; mostrar(); });
            col.addView(marcos[i], new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        }
        col.addView(texto("Fondo", 14, WidgetDibujo.SUAVE, false), margen(22, 8));
        LinearLayout fila = new LinearLayout(this);
        String[] f = {"Negro", "Traslúcido"};
        for (int i = 0; i < 2; i++) {
            final int k = i;
            fondos[i] = texto(f[i], 15, WidgetDibujo.CLARO, false);
            fondos[i].setGravity(Gravity.CENTER);
            fondos[i].setOnClickListener(v -> { trasluz = k == 1; mostrar(); });
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, px(48), 1);
            if (i == 1) lp.leftMargin = px(8);
            fila.addView(fondos[i], lp);
        }
        col.addView(fila);
        TextView listo = texto("Guardar", 17, WidgetDibujo.NEGRO, true);
        listo.setGravity(Gravity.CENTER);
        listo.setBackground(caja(WidgetDibujo.VERDE, 0, 26));
        listo.setOnClickListener(v -> guardar());
        LinearLayout.LayoutParams lp = margen(28, 0);
        lp.height = px(52);
        col.addView(listo, lp);

        ScrollView s = new ScrollView(this);
        s.setBackgroundColor(WidgetDibujo.NEGRO);
        s.setFillViewport(true);
        s.setFitsSystemWindows(true);
        s.addView(col);
        getWindow().getDecorView().setBackgroundColor(WidgetDibujo.NEGRO);
        setContentView(s);
        mostrar();
    }

    @Override
    protected void onSaveInstanceState(Bundle b) {
        super.onSaveInstanceState(b);
        b.putString("estilo", estilo);
        b.putBoolean("trasluz", trasluz);
    }

    private int px(float dp) { return Math.round(dp * d); }

    private TextView texto(String t, float tam, int color, boolean fuerte) {
        TextView v = new TextView(this);
        v.setText(t);
        v.setTextSize(tam);
        v.setTextColor(color);
        try { v.setTypeface(androidx.core.content.res.ResourcesCompat.getFont(this, fuerte ? R.font.mona_angosta : R.font.mona_texto)); } catch (Exception e) { /* la del sistema */ }
        return v;
    }

    private LinearLayout.LayoutParams margen(int arriba, int abajo) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.topMargin = px(arriba);
        lp.bottomMargin = px(abajo);
        return lp;
    }

    private GradientDrawable caja(int color, int borde, float radio) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(color);
        g.setCornerRadius(px(radio));
        if (borde != 0) g.setStroke(px(2), borde);
        return g;
    }

    /** Un fondo de pantalla de muestra: ahí se nota la diferencia entre negro y traslúcido. */
    private GradientDrawable pared(boolean elegida) {
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[]{0xFF8FA3B5, 0xFF5C6E86, 0xFF8B7A86});
        g.setCornerRadius(px(24));
        g.setStroke(px(3), elegida ? WidgetDibujo.VERDE : Color.TRANSPARENT);
        return g;
    }

    private void mostrar() {
        AppWidgetManager mgr = AppWidgetManager.getInstance(this);
        Object[] fila = ModusWidget.filaDe(mgr, id);
        int[] dp = ModusWidget.tamano(this, mgr, id, fila);
        float cabe = getResources().getDisplayMetrics().widthPixels / d - 68;
        int w = px(Math.min(dp[0], cabe)), h = px(Math.min(dp[1], 200));
        String hoy = WidgetAcciones.hoy();
        JSONObject est = ModusWidget.estado(this);
        try { est.put("_tomas", WidgetAcciones.tomas(this)); } catch (Exception e) { /* sin historia */ }
        for (int i = 0; i < 2; i++) {
            boolean si = ESTILOS[i].equals(estilo);
            fotos[i].setImageBitmap(WidgetDibujo.plano(this, (String) fila[1], w, h, est, hoy, WidgetAcciones.tomasDe(this, hoy), null, 0, true, ESTILOS[i], trasluz).bmp);
            marcos[i].setBackground(pared(si));
            marcos[i].setSelected(si);
            boolean este = (i == 1) == trasluz;
            fondos[i].setBackground(caja(este ? WidgetDibujo.NEGRO3 : WidgetDibujo.NEGRO2, este ? WidgetDibujo.VERDE : 0, 24));
            fondos[i].setSelected(este);
        }
    }

    private void guardar() {
        WidgetAjustes.guardar(this, id, estilo, trasluz);
        AppWidgetManager mgr = AppWidgetManager.getInstance(this);
        try { ModusWidget.pintar(this, mgr, id, ModusWidget.filaDe(mgr, id)); } catch (Exception e) { /* se pinta en la próxima vuelta */ }
        setResult(RESULT_OK, new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id));
        finish();
    }
}
