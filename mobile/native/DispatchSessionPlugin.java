package com.twofly.dispatch;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONObject;

@CapacitorPlugin(name = "DispatchSession")
public class DispatchSessionPlugin extends Plugin {
    private static final String ALIAS = "com.twofly.dispatch.session.v1";

    private SharedPreferences preferences() {
        return getContext().getSharedPreferences("dispatch_session", Context.MODE_PRIVATE);
    }

    private synchronized SecretKey key() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        if (store.containsAlias(ALIAS)) return (SecretKey) store.getKey(ALIAS, null);
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        generator.init(new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256).build());
        return generator.generateKey();
    }

    @PluginMethod
    public void setSession(PluginCall call) {
        try {
            String value = call.getString("value", "");
            if (value.length() > 8192) throw new Exception("Invalid session");
            JSONObject session = new JSONObject(value);
            if (!session.getString("access_token").matches("[a-f0-9]{64}") || session.getLong("expires_at") <= 0)
                throw new Exception("Invalid session");
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, key());
            String encrypted = Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP) + ":" +
                    Base64.encodeToString(cipher.doFinal(value.getBytes(StandardCharsets.UTF_8)), Base64.NO_WRAP);
            if (!preferences().edit().putString("session", encrypted).commit()) throw new Exception("Storage unavailable");
            call.resolve();
        } catch (Exception error) { call.reject("Could not save this sign-in on the device."); }
    }

    @PluginMethod
    public void getSession(PluginCall call) {
        JSObject result = new JSObject();
        try {
            String encrypted = preferences().getString("session", "");
            if (encrypted.isEmpty()) { result.put("value", ""); call.resolve(result); return; }
            String[] parts = encrypted.split(":", 2);
            if (parts.length != 2) throw new Exception("Invalid session");
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, Base64.decode(parts[0], Base64.NO_WRAP)));
            result.put("value", new String(cipher.doFinal(Base64.decode(parts[1], Base64.NO_WRAP)), StandardCharsets.UTF_8));
        } catch (Exception error) {
            preferences().edit().remove("session").commit();
            result.put("value", "");
        }
        call.resolve(result);
    }

    @PluginMethod
    public void clearSession(PluginCall call) {
        if (preferences().edit().remove("session").commit()) call.resolve();
        else call.reject("Could not clear the saved sign-in.");
    }
}
