package com.farmfura.app.ui.screens.auth

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.farmfura.app.domain.repository.FarmfuraRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class LoginViewModel @Inject constructor(
    private val repository: FarmfuraRepository
) : ViewModel() {

    private val _uiState = MutableStateFlow<LoginUiState>(LoginUiState.Idle)
    val uiState: StateFlow<LoginUiState> = _uiState

    fun sendOtp(phone: String) {
        viewModelScope.launch {
            _uiState.value = LoginUiState.Loading
            repository.sendOtp(phone)
                .onSuccess { _uiState.value = LoginUiState.OtpSent }
                .onFailure { _uiState.value = LoginUiState.Error(it.message ?: "Failed to send OTP") }
        }
    }

    fun verifyOtp(phone: String, otp: String) {
        viewModelScope.launch {
            _uiState.value = LoginUiState.Loading
            repository.verifyOtp(phone, otp)
                .onSuccess { _uiState.value = LoginUiState.Success(it.admin) }
                .onFailure { _uiState.value = LoginUiState.Error(it.message ?: "Invalid OTP") }
        }
    }

    fun firebaseLogin(idToken: String) {
        viewModelScope.launch {
            _uiState.value = LoginUiState.Loading
            repository.firebaseLogin(idToken)
                .onSuccess { _uiState.value = LoginUiState.Success(it.admin) }
                .onFailure { _uiState.value = LoginUiState.Error(it.message ?: "Google Login Failed") }
        }
    }
}

sealed class LoginUiState {
    object Idle : LoginUiState()
    object Loading : LoginUiState()
    object OtpSent : LoginUiState()
    data class Success(val isAdmin: Boolean) : LoginUiState()
    data class Error(val message: String) : LoginUiState()
}
