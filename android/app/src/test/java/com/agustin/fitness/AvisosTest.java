package com.agustin.fitness;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;

import androidx.test.core.app.ApplicationProvider;

import org.json.JSONObject;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.Shadows;
import org.robolectric.annotation.Config;

/** Los carteles programados: su hora, el reinicio, los vencidos y el toque. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = {28, 33, 36})
public class AvisosTest {
    private Context c;
    private long ahora;

    @Before public void antes() {
        c = ApplicationProvider.getApplicationContext();
        ahora = System.currentTimeMillis();
        Shadows.shadowOf((android.app.Application) c).grantPermissions(android.Manifest.permission.POST_NOTIFICATIONS);
    }

    private JSONObject aviso(String tipo, int id, long cuando, long caduca) throws Exception {
        return AvisoFotosTest.cartel(tipo).put("id", id).put("cuando", cuando).put("caduca", caduca)
                .put("canal", "recordatorio".equals(tipo) ? "modusfit-reminder-v1" : "modusfit-social-v1").put("accion", "iniciar").put("ir", "rutina").put("dayKey", "push");
    }
    private Notification visible(int id) { return Shadows.shadowOf(c.getSystemService(NotificationManager.class)).getNotification(id); }
    private int alarmas() { return Shadows.shadowOf(c.getSystemService(AlarmManager.class)).getScheduledAlarms().size(); }
    private void recibir(Intent i) { new AvisosReceiver().onReceive(c, i); }

    @Test public void sinHoraSaleYa() throws Exception {
        Avisos.poner(c, aviso("llego", 77, 0, 0));
        assertNotNull(visible(77).contentView);
        assertEquals("Martina empezó a entrenar", visible(77).extras.getString(Notification.EXTRA_TITLE));
        assertEquals(0, alarmas());
    }

    @Test public void programadoSobreviveAlReinicio() throws Exception {
        Avisos.poner(c, aviso("recordatorio", 9200, ahora + 3600000, ahora + 7200000));
        assertNull(visible(9200));
        assertEquals(1, alarmas());
        // Apagar el teléfono borra las alarmas.
        AlarmManager am = c.getSystemService(AlarmManager.class);
        am.cancel(Shadows.shadowOf(am).getScheduledAlarms().get(0).operation);
        assertEquals(0, alarmas());
        recibir(new Intent(Intent.ACTION_BOOT_COMPLETED));
        assertEquals(1, alarmas());
        assertNull("todavía no es la hora", visible(9200));
        // La hora: el mismo intent que lleva la alarma.
        recibir(Shadows.shadowOf(Shadows.shadowOf(am).getScheduledAlarms().get(0).operation).getSavedIntent());
        assertNotNull(visible(9200));
        recibir(new Intent(Intent.ACTION_BOOT_COMPLETED));
        assertTrue(c.getSharedPreferences("modusfit_avisos", 0).getAll().isEmpty());
    }

    @Test public void apagadoALaHora() throws Exception {
        android.content.SharedPreferences p = c.getSharedPreferences("modusfit_avisos", 0);
        p.edit().putString("9200", aviso("recordatorio", 9200, ahora - 3600000, ahora + 3600000).toString())
                .putString("9201", aviso("recordatorio", 9201, ahora - 90000000, ahora - 3600000).toString())
                .putString("9202", "roto").commit();
        recibir(new Intent(Intent.ACTION_MY_PACKAGE_REPLACED));
        assertNotNull("todavía es hoy", visible(9200));
        assertNull("el de ayer no sale", visible(9201));
        assertTrue(p.getAll().isEmpty());
    }

    @Test public void quitarlo() throws Exception {
        Avisos.poner(c, aviso("recordatorio", 9200, ahora + 3600000, ahora + 7200000));
        Avisos.poner(c, aviso("recordatorio", 9201, ahora + 3600000, ahora + 7200000));
        Avisos.quitar(c, 9200);
        assertEquals("sólo el suyo", 1, alarmas());
        assertFalse(c.getSharedPreferences("modusfit_avisos", 0).contains("9200"));
        Avisos.poner(c, aviso("reto", 78, 0, 0));
        Avisos.quitar(c, 78);
        assertNull(visible(78));
    }

    @Test public void elToqueDiceQueSeToco() throws Exception {
        Avisos.poner(c, aviso("recordatorio", 9200, 0, 0));
        Intent i = Shadows.shadowOf(visible(9200).contentIntent).getSavedIntent();
        assertEquals(Avisos.TOCADO, i.getAction());
        assertEquals("modusfit://aviso/9200/tap", i.getDataString());
        assertEquals("push", i.getStringExtra("dayKey"));
        assertTrue((visible(9200).flags & Notification.FLAG_AUTO_CANCEL) != 0);
    }
}
