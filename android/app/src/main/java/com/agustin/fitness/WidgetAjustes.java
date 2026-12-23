package com.agustin.fitness;

import android.content.Context;
import android.content.SharedPreferences;

/** Cómo se ve cada widget puesto: negro (de fábrica) o traslúcido. */
final class WidgetAjustes {
    private WidgetAjustes() {}

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("modusfit_widget_aspecto", Context.MODE_PRIVATE); }

    static boolean trasluz(Context c, int id) { return prefs(c).getBoolean("trasluz_" + id, false); }

    static void guardar(Context c, int id, boolean trasluz) {
        prefs(c).edit().putBoolean("trasluz_" + id, trasluz).apply();
    }

    static void olvidar(Context c, int id) { prefs(c).edit().remove("trasluz_" + id).apply(); }
}
