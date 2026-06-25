package com.farmfura.app.ui.screens.admin.ai

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.farmfura.app.data.remote.AiInsightsResponse
import com.farmfura.app.data.remote.FarmfuraApi
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class AdminAiViewModel @Inject constructor(
    private val api: FarmfuraApi
) : ViewModel() {

    private val _uiState = MutableStateFlow<AdminAiUiState>(AdminAiUiState.Loading)
    val uiState: StateFlow<AdminAiUiState> = _uiState

    init {
        loadAiInsights()
    }

    fun loadAiInsights() {
        viewModelScope.launch {
            _uiState.value = AdminAiUiState.Loading
            try {
                val response = api.getAiInsights()
                _uiState.value = AdminAiUiState.Success(response)
            } catch (e: Exception) {
                _uiState.value = AdminAiUiState.Error(e.message ?: "Failed to generate AI insights")
            }
        }
    }
}

sealed class AdminAiUiState {
    object Loading : AdminAiUiState()
    data class Success(val data: AiInsightsResponse) : AdminAiUiState()
    data class Error(val message: String) : AdminAiUiState()
}
