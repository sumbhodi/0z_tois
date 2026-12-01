window.MONACO_SEED = { name: "hello.html", content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Hello, Monaco GP</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #111; color: #eee; padding: 2rem; }
    button { font-size: 1.25rem; padding: .75rem 1.5rem; border-radius: 10px; }
  </style>
</head>
<body>
  <h1>Hello, Monaco GP</h1>
  <p>Press the button. Then ask Squiggy what it does.</p>
  <button id="go">Start your engines</button>
  <p id="out"></p>
  <script>
    document.getElementById('go').addEventListener('click', () => {
      document.getElementById('out').textContent = 'Lights out, and away we go.'
    })
  </script>
</body>
</html>
` }
