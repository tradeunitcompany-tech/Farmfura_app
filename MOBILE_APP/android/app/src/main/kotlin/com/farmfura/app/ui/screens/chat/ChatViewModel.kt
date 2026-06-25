package com.farmfura.app.ui.screens.chat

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

data class Message(val text: String, val isFromUser: Boolean)

@HiltViewModel
class ChatViewModel @Inject constructor(
    private val api: FarmfuraApi,
    private val sessionManager: SessionManager
) : ViewModel() {

    private val _messages = MutableStateFlow<List<Message>>(listOf(Message("Hello! How can I help you with Farmfura today?", false)))
    val messages: StateFlow<List<Message>> = _messages

    private val _isLoading = MutableStateFlow(false)
    val isLoading: StateFlow<Boolean> = _isLoading

    fun sendMessage(text: String) {
        if (text.isBlank()) return
        
        val userMsg = Message(text, true)
        _messages.value = _messages.value + userMsg
        
        viewModelScope.launch {
            _isLoading.value = true
            try {
                val lang = sessionManager.language.first()
                val response = api.chatWithAi(ChatRequest(text, lang))
                _messages.value = _messages.value + Message(response.response, false)
            } catch (e: Exception) {
                _messages.value = _messages.value + Message("Sorry, I'm having trouble connecting. Please try again later.", false)
            } finally {
                _isLoading.value = false
            }
        }
    }
}
