package com.farmfura.app.ui.screens.admin

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.farmfura.app.data.remote.AdminSummary
import com.farmfura.app.data.remote.FarmfuraApi
import com.farmfura.app.util.SessionManager
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class AdminViewModel @Inject constructor(
    private val api: FarmfuraApi,
    private val sessionManager: SessionManager
) : ViewModel() {

    private val _uiState = MutableStateFlow<AdminUiState>(AdminUiState.Loading)
    val uiState: StateFlow<AdminUiState> = _uiState

    init {
        loadSummary()
    }

    fun loadSummary() {
        viewModelScope.launch {
            _uiState.value = AdminUiState.Loading
            try {
                val summary = api.getAdminSummary()
                _uiState.value = AdminUiState.Success(summary)
            } catch (e: Exception) {
                _uiState.value = AdminUiState.Error(e.message ?: "Failed to load summary")
            }
        }
    }

    fun logout() {
        viewModelScope.launch {
            sessionManager.clearSession()
        }
    }
}

sealed class AdminUiState {
    object Loading : AdminUiState()
    data class Success(val summary: AdminSummary) : AdminUiState()
    data class Error(val message: String) : AdminUiState()
}
