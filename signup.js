const signupForm = document.getElementById('signupForm');

signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const Fullname = document.getElementById('fullname').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    try {
        const response = await fetch('http://localhost:3000/api/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ Fullname, email, password }),
        });

        const data = await response.json();

        if (response.ok) {
    alert(data.message);
    localStorage.setItem('user', JSON.stringify(data.user));
    window.location.href = 'citizen-module/citizen.html';
} else {
            alert(data.message);
        }
    } catch (err) {
        alert('Could not connect to the server. Make sure backend is running!');
    }
});