export async function api(path, options = {}) {
  const user = JSON.parse(localStorage.getItem("user"));
  const res = await fetch(`http://localhost:5000/api${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${user?.token}`,
    },
  });

  // login expired or invalid: clear it and go to the login page
  if (res.status === 401) {
    localStorage.removeItem("user");
    window.location.assign("/login");
    return new Promise(() => {});
  }

  const data = await res.json();
  if (!res.ok) throw new Error(data.message);
  return data;
}