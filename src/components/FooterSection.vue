<template>
  <footer class="site-footer">
    <div class="footer-inner">
      <p>© 2026 Mimgv. Use face matching responsibly and with consent.</p>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  border-top: 1px solid var(--ln);
  padding: 28px 0 calc(28px + env(safe-area-inset-bottom, 0px));
  color: var(--mu);
  font-size: 0.85rem;
  text-align: center;
}

.footer-inner {
  max-width: 1120px;
  margin: 0 auto;
  padding: 0 20px;
}

.site-footer p {
  margin: 0;
  line-height: 1.5;
  word-break: break-word;
  overflow-wrap: break-word;
}

@media (max-width: 560px) {
  .site-footer {
    padding: 22px 0 calc(22px + env(safe-area-inset-bottom, 0px));
    font-size: 0.8rem;
  }

  .footer-inner {
    padding: 0 16px;
  }
}

@media (max-width: 360px) {
  .site-footer {
    font-size: 0.75rem;
    padding: 18px 0 calc(18px + env(safe-area-inset-bottom, 0px));
  }

  .footer-inner {
    padding: 0 12px;
  }
}
</style>