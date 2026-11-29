<script setup>
import { ref, computed } from 'vue'
import { store } from '../store'
import { copy } from '../lib/clipboard'

const lang = ref('curl')
const code = computed(() => {
  const k = store.apiKey
  return {
    curl: `curl -X POST https://api.mimgv.com/v1/compare \\
  -H "Authorization: Bearer ${k}" \\
  -F image_a=@face1.jpg \\
  -F image_b=@face2.jpg \\
  -F threshold=80`,
    js: `const fd = new FormData();
fd.append("image_a", fileA);
fd.append("image_b", fileB);
fd.append("threshold", 80);

const res = await fetch("https://api.mimgv.com/v1/compare", {
  method: "POST",
  headers: { Authorization: "Bearer ${k}" },
  body: fd
});
console.log(await res.json());`,
    py: `import requests

r = requests.post(
  "https://api.mimgv.com/v1/compare",
  headers={"Authorization": "Bearer ${k}"},
  files={"image_a": open("face1.jpg","rb"),
         "image_b": open("face2.jpg","rb")},
  data={"threshold": 80})
print(r.json())`,
  }[lang.value]
})
</script>

<template>
  <section id="docs" style="padding-top:10px">
    <div class="w">
      <h2>Developer docs</h2>
      <p>Integrate face matching with a single request.</p>
      <button class="btn" @click="$emit('open-modal', 'free')">Generate API key</button>

      <div class="docs">
        <div class="sd">
          <a href="#d1">Quickstart</a>
          <a href="#d2">Authentication</a>
          <a href="#d3">Parameters</a>
          <a href="#d4">Response</a>
          <a href="#d5">Rate limits</a>
        </div>

        <div class="docs-body">
          <h3 id="d1">Quickstart</h3>
          <div class="ep">
            <b>POST</b> https://api.mimgv.com/v1/compare
          </div>

          <div class="tabs">
            <button
              v-for="l in ['curl', 'js', 'py']"
              :key="l"
              :class="{ on: lang === l }"
              @click="lang = l"
            >
              {{ { curl: 'cURL', js: 'JavaScript', py: 'Python' }[l] }}
            </button>
          </div>
          <pre class="docs-pre">{{ code }}</pre>

          <h3 id="d2" style="margin-top:32px">Authentication</h3>
          <p>
            Send your key as a bearer token:
            <code>Authorization: Bearer YOUR_API_KEY</code>
          </p>

          <h3 id="d3" style="margin-top:32px">Parameters</h3>
          <div class="tw">
            <table>
              <thead>
                <tr>
                  <th>Field</th>
                  <th>Type</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><code>image_a</code></td>
                  <td>file | url</td>
                  <td>First face image</td>
                </tr>
                <tr>
                  <td><code>image_b</code></td>
                  <td>file | url</td>
                  <td>Second face image</td>
                </tr>
                <tr>
                  <td><code>threshold</code></td>
                  <td>number</td>
                  <td>50 to 99, default 80</td>
                </tr>
              </tbody>
            </table>
          </div>

          <h3 id="d4">Response</h3>
          <pre class="docs-pre docs-pre--single" style="border-radius:12px">{
  "match": true,
  "similarity": 94.2,
  "threshold": 80,
  "request_id": "req_8f3k2l"
}</pre>

          <h3 id="d5" style="margin-top:32px">Rate limits</h3>
          <div class="tw">
            <table>
              <thead>
                <tr>
                  <th>Plan</th>
                  <th>Daily</th>
                  <th>Burst</th>
                  <th>Price</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Free</td>
                  <td>10 verifications</td>
                  <td>5 / minute</td>
                  <td>₦0</td>
                </tr>
                <tr>
                  <td>Pay as you go</td>
                  <td>1,000 / month</td>
                  <td>100 / second</td>
                  <td>₦32,000 / mo</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            Free keys that exceed the limit get
            <code>429 Too Many Requests</code>. Check
            <code>X-RateLimit-Remaining</code> on every response.
          </p>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* =========================================================
   Layout: shrink grid + margin before collapsing sidebar
   ========================================================= */
.docs {
  display: grid;
  grid-template-columns: 200px minmax(0, 1fr); /* minmax(0,1fr) prevents the content column from overflowing */
  gap: 28px;
  margin-top: 28px;
}

.docs-body {
  min-width: 0; /* allow code blocks to shrink */
}

/* =========================================================
   Endpoint pill (.ep) — allow wrap on small screens
   ========================================================= */
.ep {
  word-break: break-all;
  white-space: normal;
  line-height: 1.5;
  padding: 8px 12px;
}

/* =========================================================
   Tabs — don't push past the viewport
   ========================================================= */
.tabs {
  display: flex;
  gap: 4px;
  margin-top: 14px;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

.tabs button {
  white-space: nowrap;
  flex: 0 0 auto;
}

/* =========================================================
   Code blocks — scroll horizontally, don't shrink font
   ========================================================= */
.docs-pre {
  max-width: 100%;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  white-space: pre;
  font-size: 0.82rem;
}

.docs-pre--single {
  border-radius: 12px;
}

/* =========================================================
   Tables — horizontal scroll on small screens
   ========================================================= */
.docs .tw {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  border-radius: 12px;
}

.docs table {
  width: 100%;
  min-width: 480px; /* keeps cells readable, triggers scroll instead of squish */
  border-collapse: collapse;
}

.docs table th,
.docs table td {
  white-space: normal;     /* let long descriptions wrap */
  word-break: break-word;
  vertical-align: top;
}

/* Keep the first two columns tight; let the description column breathe */
.docs table th:nth-child(1),
.docs table td:nth-child(1) {
  width: 28%;
}

.docs table th:nth-child(2),
.docs table td:nth-child(2) {
  width: 22%;
}

/* =========================================================
   Tablet / mobile — collapse sidebar and stack sections
   ========================================================= */
@media (max-width: 820px) {
  .docs {
    grid-template-columns: 1fr;
    gap: 20px;
  }

  .sd {
    display: none;
  }

  /* Reduce top margins that were designed for the sidebar layout */
  .docs-body h3 {
    scroll-margin-top: 90px;
  }
}

/* =========================================================
   Phone — tighter padding, code block tweaks
   ========================================================= */
@media (max-width: 560px) {
  .docs {
    gap: 16px;
  }

  .ep {
    font-size: 0.78rem;
    padding: 8px 10px;
  }

  .docs-pre {
    font-size: 0.75rem;
    padding: 14px;
    border-radius: 10px;
  }

  .docs table {
    min-width: 420px;
    font-size: 0.82rem;
  }

  .docs table th,
  .docs table td {
    padding: 8px 10px;
  }

  .docs table code {
    font-size: 0.72rem;
    padding: 1px 5px;
  }

  .tabs button {
    padding: 7px 12px;
    font-size: 0.8rem;
  }
}

/* =========================================================
   Very small screens
   ========================================================= */
@media (max-width: 400px) {
  .docs table {
    min-width: 380px;
    font-size: 0.78rem;
  }

  .docs-pre {
    font-size: 0.7rem;
  }
}
</style>