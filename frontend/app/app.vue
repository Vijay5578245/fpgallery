<template>
  <div>
    <NuxtRouteAnnouncer />
    <!-- One canvas for the whole app, outside <NuxtPage> so navigation never rebuilds it. -->
    <ClientOnly>
      <GalleryStage />
    </ClientOnly>
    <NuxtPage />
  </div>
</template>
