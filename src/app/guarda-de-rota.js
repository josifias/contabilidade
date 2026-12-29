// Guarda de rota rápida: sem token do Supabase Auth no localStorage, volta
  // já para o login (evita piscar a tela). A validação de verdade é no main.js.
  try {
    if (!localStorage.getItem("sb-qltkrmpftevxkxzliejl-auth-token")) {
      location.replace("login.html");
    }
  } catch (e) {
    location.replace("login.html");
  }
