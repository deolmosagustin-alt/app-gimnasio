package com.agustin.fitness;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

// La hora de un cartel programado, y el reinicio del teléfono o la
// actualización de la app, que borran las alarmas (ver Avisos.java).
public class AvisosReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        Context c = context.getApplicationContext();
        if (!Avisos.SALE.equals(intent.getAction())) { Avisos.reponer(c); return; }
        try { Avisos.sale(c, Integer.parseInt(intent.getData().getLastPathSegment())); } catch (Exception ignored) { }
    }
}
