package com.farmfura.app.util

object Config {
    /**
     * Set this to true to use the production cloud backend.
     * Set to false for local development using the Mobile Backend on port 3002.
     */
    const val IS_PRODUCTION = false

    /**
     * Your Production Backend URL (e.g., https://api.farmfura.com/api/)
     */
    const val PRODUCTION_BASE_URL = "https://your-farmfura-backend.herokuapp.com/api/"

    /**
     * Local Development URL
     * Use 10.0.2.2 for Android Emulator
     * Use your computer's IP (e.g., 192.168.1.5) for Physical Devices
     * Make sure your backend is running on port 3002
     */
    const val LOCAL_BASE_URL = "http://10.0.2.2:3002/api/" // Changed from 192.168.1.5 to 10.0.2.2 for Emulator

    val BASE_URL = if (IS_PRODUCTION) PRODUCTION_BASE_URL else LOCAL_BASE_URL
}
