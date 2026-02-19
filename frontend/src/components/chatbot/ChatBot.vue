<script setup>
import { ref, nextTick, computed } from 'vue';
import { useRoute } from 'vue-router';
import { Icon } from '@iconify/vue';
import axios from 'axios';
import { useAuthStore } from '@/stores/auth';

const authStore = useAuthStore();
const route = useRoute();
const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || '/api'
});

const isVisible = computed(() => {
    return !!authStore.token && 
           authStore.user?.role !== 'Admin' && 
           !['SignIn', 'SignUp'].includes(route.name);
});

api.interceptors.request.use((config) => {
    if (authStore.token) {
        config.headers.Authorization = `Bearer ${authStore.token}`;
    }
    return config;
});

const isOpen = ref(false);
const messages = ref([
    { role: 'assistant', content: 'System Initialized. I am your specialized hardware configuration assistant. How can I optimize your build today?' }
]);
const userInput = ref('');
const isLoading = ref(false);
const messagesContainer = ref(null);

const toggleChat = () => {
    isOpen.value = !isOpen.value;
    if (isOpen.value) scrollToBottom();
};

const scrollToBottom = async () => {
    await nextTick();
    if (messagesContainer.value) {
        messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight;
    }
};

const sendMessage = async () => {
    if (!userInput.value.trim() || isLoading.value) return;

    const text = userInput.value;
    messages.value.push({ role: 'user', content: text });
    userInput.value = '';
    isLoading.value = true;
    scrollToBottom();

    try {
        const response = await api.post('/chat', { message: text });
        messages.value.push({ role: 'assistant', content: response.data.response });
    } catch (error) {
        messages.value.push({ role: 'assistant', content: "Connection severed. Unable to reach neural core." });
    } finally {
        isLoading.value = false;
        scrollToBottom();
    }
};
</script>

<template>
    <div v-if="isVisible" class="fixed top-24 right-6 z-[9000] font-sans flex flex-col items-end gap-2 group/chat">
        
        <!-- Hover Label -->
        <div class="absolute right-[4.5rem] top-4 bg-white px-3 py-1.5 rounded-lg shadow-md border border-gray-100 text-xs font-bold text-gray-600 opacity-0 group-hover/chat:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
            AI TECHNICIAN
            <div class="absolute right-[-4px] top-1/2 -translate-y-1/2 w-2 h-2 bg-white rotate-45 border-t border-r border-gray-100"></div>
        </div>

        <!-- Toggle Button -->
        <button 
            @click="toggleChat"
            class="group relative flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 border border-amber-400 shadow-xl hover:scale-110 active:scale-95 transition-all duration-300 z-50 overflow-hidden"
        >   
            <div class="absolute inset-0 bg-white/0 group-hover:bg-white/20 transition-colors"></div>
            
            <!-- Glow Effect behind icon -->
            <div class="absolute w-full h-full bg-white/20 blur-xl opacity-0 group-hover:opacity-100 transition-opacity"></div>

            <Icon v-if="!isOpen" icon="mdi:robot-happy" class="text-3xl text-white relative z-10 group-hover:rotate-12 transition-transform" />
            <Icon v-else icon="mdi:chevron-down" class="text-3xl text-white relative z-10" />
            
            <!-- Notification Dot -->
            <span v-if="!isOpen" class="absolute top-3 right-3 w-3 h-3 bg-red-500 rounded-full border-2 border-amber-500 z-20 animate-pulse"></span>
        </button>

        <!-- Chat Window -->
        <transition name="slide-fade">
            <div v-if="isOpen" class="mr-2 mt-2 bg-white/95 backdrop-blur-xl w-[320px] h-[500px] rounded-2xl shadow-2xl flex flex-col border border-gray-200 overflow-hidden ring-1 ring-gray-100 origin-top-right">
                
                <!-- Header -->
                <div class="p-3 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center relative overflow-hidden">
                    <div class="absolute inset-0 bg-gradient-to-r from-amber-500/5 to-transparent"></div>
                    <div class="relative flex items-center gap-3">
                        <div class="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center shadow-md shadow-amber-500/20">
                            <Icon icon="mdi:robot-happy" class="text-white text-lg" />
                        </div>
                        <div class="flex flex-col">
                            <span class="font-black text-gray-900 text-xs tracking-wide uppercase" style="font-family: 'Outfit', sans-serif;">BuildMaster AI</span>
                            <span class="text-[9px] text-emerald-600 font-mono flex items-center gap-1.5 uppercase tracking-wider">
                                <span class="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                                Online
                            </span>
                        </div>
                    </div>
                </div>

                <!-- Messages Area -->
                <div ref="messagesContainer" class="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-gray-200 scrollbar-track-transparent">
                    <div 
                        v-for="(msg, index) in messages" 
                        :key="index"
                        class="flex flex-col max-w-[85%]"
                        :class="msg.role === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'"
                    >   
                        <span class="text-[9px] uppercase font-mono text-gray-400 mb-1 ml-1" v-if="msg.role === 'assistant'">AI_RESPONSE</span>
                        <div 
                            :class="[
                                'p-3 rounded-2xl text-xs leading-relaxed shadow-sm',
                                msg.role === 'user' 
                                    ? 'bg-amber-500 text-white rounded-br-none font-bold' 
                                    : 'bg-gray-100 border border-gray-200 text-gray-800 rounded-bl-none'
                            ]"
                        >
                            {{ msg.content }}
                        </div>
                    </div>

                    <!-- Loading -->
                    <div v-if="isLoading" class="flex flex-col items-start mr-auto max-w-[85%]">
                        <div class="bg-gray-100 border border-gray-200 p-3 rounded-2xl rounded-bl-none flex items-center gap-1">
                            <div class="w-1 h-1 bg-gray-400 rounded-full animate-bounce"></div>
                            <div class="w-1 h-1 bg-gray-400 rounded-full animate-bounce delay-75"></div>
                            <div class="w-1 h-1 bg-gray-400 rounded-full animate-bounce delay-150"></div>
                        </div>
                    </div>
                </div>

                <!-- Input Area -->
                <div class="p-3 bg-gray-50/50 border-t border-gray-100 backdrop-blur-sm">
                    <form @submit.prevent="sendMessage" class="relative group">
                        <input 
                            v-model="userInput"
                            placeholder="Type your query..."
                            class="w-full bg-white text-gray-900 rounded-xl pl-3 pr-10 py-3 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500/50 transition-all border border-gray-200 font-mono placeholder-gray-400 shadow-sm"
                        />
                        <button 
                            type="submit" 
                            :disabled="isLoading || !userInput.trim()"
                            class="absolute right-1.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-amber-500 p-1.5 rounded-lg disabled:opacity-50 transition-all hover:scale-110"
                        >
                            <Icon icon="mdi:send" class="text-lg" />
                        </button>
                    </form>
                </div>

            </div>
        </transition>

    </div>
</template>

<style scoped>
.slide-fade-enter-active,
.slide-fade-leave-active {
  transition: all 0.3s ease-out;
}

.slide-fade-enter-from,
.slide-fade-leave-to {
  opacity: 0;
  transform: translateY(-20px) scale(0.95);
}
</style>
