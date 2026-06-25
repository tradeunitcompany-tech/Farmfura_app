package com.farmfura.app.ui.screens.admin.ai

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.farmfura.app.data.remote.ChatRequest
import com.farmfura.app.data.remote.FarmfuraApi
import com.farmfura.app.util.SessionManager
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import javax.inject.Inject

data class AdminChatMessage(val text: String, val isFromAdmin: Boolean)

@HiltViewModel
class AdminChatViewModel @Inject constructor(
    private val api: FarmfuraApi,
    private val sessionManager: SessionManager
) : ViewModel() {

    private val _messages = MutableStateFlow<List<AdminChatMessage>>(listOf(AdminChatMessage("Welcome to the Executive Suite. I'm your AI Business Assistant. How can I help you analyze the platform today?", false)))
    val messages: StateFlow<List<AdminChatMessage>> = _messages

    private val _isLoading = MutableStateFlow(false)
    val isLoading: StateFlow<Boolean> = _isLoading

    fun sendMessage(text: String) {
        if (text.isBlank()) return
        
        val adminMsg = AdminChatMessage(text, true)
        _messages.value = _messages.value + adminMsg
        
        viewModelScope.launch {
            _isLoading.value = true
            try {
                val lang = sessionManager.language.first()
                val response = api.adminAiChat(ChatRequest(text, lang))
                _messages.value = _messages.value + AdminChatMessage(response.response, false)
            } catch (e: Exception) {
                _messages.value = _messages.value + AdminChatMessage("Error: Failed to process request. Please check your connectivity.", false)
            } finally {
                _isLoading.value = false
            }
        }
    }
}
