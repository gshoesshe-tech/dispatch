package com.twofly.dispatch;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(DispatchSessionPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
