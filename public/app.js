async function register() {
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    const res = await fetch("/register", {
        method: "POST",
        headers: {"Content-Type":"application/json"},
        body: JSON.stringify({ email, password })
    });

    document.getElementById("msg").innerText = await res.text();
}

async function login() {
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    const res = await fetch("/login", {
        method: "POST",
        headers: {"Content-Type":"application/json"},
        body: JSON.stringify({ email, password })
    });

    const data = await res.json();

    if (data.token) {
        localStorage.setItem("token", data.token);
        window.location.href = "/dashboard.html";
    }
}

async function loadProfile() {
    const token = localStorage.getItem("token");

    const res = await fetch("/profile", {
        headers: { "Authorization": token }
    });

    const data = await res.json();

    document.getElementById("profile").innerText =
        JSON.stringify(data, null, 2);
}

async function upload() {
    const token = localStorage.getItem("token");
    const file = document.getElementById("file").files[0];

    const form = new FormData();
    form.append("file", file);

    const res = await fetch("/upload", {
        method: "POST",
        headers: { "Authorization": token },
        body: form
    });

    const data = await res.json();

    document.getElementById("msg").innerText =
        JSON.stringify(data);
}
