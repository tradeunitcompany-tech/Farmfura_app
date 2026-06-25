package com.farmfura.app.ui.screens.home

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.farmfura.app.domain.model.Product
import com.farmfura.app.domain.repository.FarmfuraRepository
import com.farmfura.app.util.SessionManager
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class HomeViewModel @Inject constructor(
    private val repository: FarmfuraRepository,
    val sessionManager: SessionManager
) : ViewModel() {

    private val _uiState = MutableStateFlow<HomeUiState>(HomeUiState.Loading)
    val uiState: StateFlow<HomeUiState> = _uiState

    private var allProducts: List<Product> = emptyList()
    val searchQuery = MutableStateFlow("")
    val selectedCategory = MutableStateFlow("All")

    init {
        loadProducts()
    }

    fun loadProducts() {
        viewModelScope.launch {
            _uiState.value = HomeUiState.Loading
            repository.getProducts()
                .onSuccess { 
                    allProducts = it
                    applyFilters()
                }
                .onFailure { _uiState.value = HomeUiState.Error(it.message ?: "Failed to load products") }
        }
    }

    fun onSearchQueryChange(query: String) {
        searchQuery.value = query
        applyFilters()
    }

    fun onCategoryChange(category: String) {
        selectedCategory.value = category
        applyFilters()
    }

    private fun applyFilters() {
        val query = searchQuery.value.lowercase()
        val category = selectedCategory.value
        
        val filtered = allProducts.filter { product ->
            val matchesQuery = product.name.lowercase().contains(query) || 
                               product.category.lowercase().contains(query)
            val matchesCategory = category == "All" || product.category == category
            matchesQuery && matchesCategory
        }
        _uiState.value = HomeUiState.Success(filtered)
    }
}

sealed class HomeUiState {
    object Loading : HomeUiState()
    data class Success(val products: List<Product>) : HomeUiState()
    data class Error(val message: String) : HomeUiState()
}
