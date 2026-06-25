package com.farmfura.app.ui.screens.cart

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.farmfura.app.data.local.CartDao
import com.farmfura.app.data.local.CartItem
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class CartViewModel @Inject constructor(
    private val cartDao: CartDao
) : ViewModel() {

    val cartItems: StateFlow<List<CartItem>> = cartDao.getCartItems()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    fun removeItem(item: CartItem) {
        viewModelScope.launch {
            cartDao.removeFromCart(item)
        }
    }

    fun updateQuantity(item: CartItem, delta: Int) {
        viewModelScope.launch {
            val newQuantity = item.quantity + delta
            if (newQuantity <= 0) {
                cartDao.removeFromCart(item)
            } else {
                cartDao.updateQuantity(item.copy(quantity = newQuantity))
            }
        }
    }

    fun clearCart() {
        viewModelScope.launch {
            cartDao.clearCart()
        }
    }
}
