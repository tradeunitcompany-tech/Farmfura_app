package com.farmfura.app.ui.screens

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.farmfura.app.util.SessionManager
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class SplashViewModel @Inject constructor(
    private val sessionManager: SessionManager
) : ViewModel() {

    private val _startDestination = MutableStateFlow<String?>(null)
    val startDestination: StateFlow<String?> = _startDestination

    init {
        checkSession()
    }

    private fun checkSession() {
        viewModelScope.launch {
            val onboardingCompleted = sessionManager.onboardingCompleted.first()
            if (!onboardingCompleted) {
                _startDestination.value = "onboarding"
                return@launch
            }

            val token = sessionManager.authToken.first()
            val isAdmin = sessionManager.isAdmin.first()
            _startDestination.value = if (token != null) {
                if (isAdmin) "admin_dashboard" else "home"
            } else {
                "login"
            }
        }
    }

    fun completeOnboarding() {
        viewModelScope.launch {
            sessionManager.setOnboardingCompleted(true)
            checkSession()
        }
    }
}
