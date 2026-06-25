# Add project specific ProGuard rules here.
# By default, the rules in this file are appended to the default ProGuard rules in
# C:\Users\...\AppData\Local\Android\Sdk\tools\proguard\proguard-android-optimize.txt
# You can edit the include path and add your own rules here.
# For more details, see
#   http://developer.android.com/guide/developing/tools-proguard.html

# Add any custom keep rules here
-keep class com.farmfura.app.domain.model.** { *; }
-keep class com.farmfura.app.data.remote.** { *; }
