<script setup>
import { useData, withBase } from 'vitepress'

const { site, theme, page } = useData()

// Same rule as VitePress's default theme: `a/b.md` matches `/a/b`, `a/index.md` matches `/a/`.
const toPath = (p) => p.replace(/(?:(^|\/)index)?\.(?:md|html)$/, '$1')
const isActive = (link) => toPath(`/${page.value.relativePath}`) === toPath(link)
</script>

<template>
  <div class="max-w-screen-md mx-auto px-4 md:px-0">
    <div id="site-header" class="flex items-center justify-between py-4 border-b mb-4">
      <a :href="withBase('/')" id="site-logo" class="flex items-center">
        <img src="pathname:///favicon.png">
        <span class="ml-4 font-semibold text-lg">{{ site.title }}</span>
      </a>
      <div class="flex text-sm gap-2">
        <a v-for="item in theme.socialLinks"
          class="text-white px-1" :style="{ background: item.color }"
          :href="item.link">{{ item.text }}</a>
      </div>
    </div>
    <div class="flex flex-col md:flex-row mb-4 items-stretch md:items-start">
      <nav class="md:w-1/4 border shadow-sm rounded p-2 text-sm flex flex-col flex-shrink-0">
        <template v-for="group, i in theme.sidebar">
          <div v-if="group.text"
            class="px-2 pt-1 pb-0.5 font-semibold text-gray-500">{{ group.text }}</div>
          <template v-for="item in group.items">
            <a v-if="isActive(item.link)"
              class="px-2 py-1 rounded m-px bg-gray-800 text-white"
              :href="withBase(item.link)">{{ item.text }}</a>
            <a v-else
              class="px-2 py-1 rounded m-px hover:bg-gray-200"
              :href="withBase(item.link)">{{ item.text }}</a>
          </template>
          <hr v-if="i < theme.sidebar.length - 1"
            class="my-1 mx-2">
        </template>
      </nav>
      <article class="min-w-0 overflow-x-auto md:w-3/4 mt-4 md:mt-0 md:ml-8 markdown-body">
        <Content />
      </article>
    </div>
  </div>
</template>

<style lang="postcss">
@import url('./style.css');
@tailwind base;
@tailwind utilities;

#site-logo img {
  width: 52px;
}
</style>
