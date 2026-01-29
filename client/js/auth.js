async function handleLogin(event) {
    event.preventDefault();
    
    const nickname = document.getElementById('nickname').value.trim();
    const password = document.getElementById('password').value;
    const errorDiv = document.getElementById('error');
    
    try {
        const response = await fetch(`${API_URL}/api/users/login/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nickname, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            setUser(data.user);
            
            if (data.user.is_admin) {
                window.location.href = '/admin.html';
            } else {
                window.location.href = '/';
            }
        } else {
            errorDiv.textContent = data.error;
        }
    } catch (error) {
        errorDiv.textContent = 'Login failed. Please try again.';
    }
}

async function handleRegister(event) {
    event.preventDefault();
    
    const email = document.getElementById('email').value.trim();
    const nickname = document.getElementById('nickname').value.trim();
    const password = document.getElementById('password').value;
    const errorDiv = document.getElementById('error');
    
    try {
        const response = await fetch(`${API_URL}/api/users/register/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, nickname, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            setUser(data.user);
            window.location.href = '/';
        } else {
            errorDiv.textContent = data.error;
        }
    } catch (error) {
        errorDiv.textContent = 'Registration failed. Please try again.';
    }
}
