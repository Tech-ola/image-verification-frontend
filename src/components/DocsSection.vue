<script setup>
import { ref, computed } from 'vue'
import { store } from '../store'
import { copy } from '../lib/clipboard'

const lang = ref('curl')
const code = computed(() => {
  const k = store.apiKey
  return {
    curl: `curl -X POST https://api.Mimgv.ai/v1/compare \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -F image_a=@face1.jpg \\
  -F image_b=@face2.jpg \\
  -F threshold=80`,
    js: `const fd = new FormData();
fd.append("image_a", fileA);
fd.append("image_b", fileB);
fd.append("threshold", 80);

const res = await fetch("https://api.Mimgv.ai/v1/compare", {
  method: "POST",
  headers: { Authorization: "Bearer YOUR_API_KEY" },
  body: fd
});
console.log(await res.json());`,
    py: `import requests

r = requests.post(
  "https://api.Mimgv.ai/v1/compare",
  headers={"Authorization": "Bearer YOUR_API_KEY"},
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
        <div>
          <h3 id="d1">Quickstart</h3>
          <div class="ep"><b>POST</b> https://api.Mimgv.ai/v1/compare</div>
          <div class="tabs">
            <button v-for="l in ['curl','js','py']" :key="l"
                    :class="{ on: lang === l }" @click="lang = l">
              {{ { curl: 'cURL', js: 'JavaScript', py: 'Python' }[l] }}
            </button>
          </div>
          <pre>{{ code }}</pre>

          <h3 id="d2" style="margin-top:32px">Authentication</h3>
          <p>Send your key as a bearer token: <code>Authorization: Bearer YOUR_API_KEY</code></p>

          <h3 id="d3" style="margin-top:32px">Parameters</h3>
          <div class="tw">
            <table>
              <thead>
                <tr><th>Field</th><th>Type</th><th>Description</th></tr>
              </thead>
              <tbody>
                <tr><td><code>image_a</code></td><td>file | url</td><td>First face image</td></tr>
                <tr><td><code>image_b</code></td><td>file | url</td><td>Second face image</td></tr>
                <tr><td><code>threshold</code></td><td>number</td><td>50 to 99, default 80</td></tr>
              </tbody>
            </table>
          </div>

          <h3 id="d4">Response</h3>
          <pre style="border-radius:12px">{
  "match": true,
  "similarity": 94.2,
  "threshold": 80,
  "request_id": "req_8f3k2l"
}</pre>

          <h3 id="d5" style="margin-top:32px">Rate limits</h3>
          <div class="tw">
            <table>
              <thead>
                <tr><th>Plan</th><th>Daily</th><th>Burst</th><th>Price</th></tr>
              </thead>
              <tbody>
                <tr><td>Free</td><td>20 verifications</td><td>5 / minute</td><td>$0</td></tr>
                <tr><td>Pay as you go</td><td>Unlimited</td><td>100 / second</td><td>$0.02 each</td></tr>
              </tbody>
            </table>
          </div>
          <p>Free keys that exceed the limit get <code>429 Too Many Requests</code>. Check <code>X-RateLimit-Remaining</code> on every response.</p>
        </div>
      </div>
    </div>
  </section>
</template>