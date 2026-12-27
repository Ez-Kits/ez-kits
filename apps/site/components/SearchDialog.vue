<template>
  <dialog class="search-dialog" aria-label="Search docs">
    <div class="flex items-center border-b border-line">
      <input type="search" placeholder="Search docs" aria-label="Search docs" autocomplete="off" spellcheck="false">
      <button type="button" data-close-search class="min-h-11 px-5 text-[15px] font-semibold">Close</button>
    </div>
    <div class="search-results" aria-live="polite" />
  </dialog>
</template>
