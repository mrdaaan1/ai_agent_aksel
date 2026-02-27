
import React from 'react';

interface ToolsViewProps {
  onClose: () => void;
}

const TOOL_CATEGORIES = [
  {
    name: 'Идеи и Исследования',
    icon: '💡',
    description: 'Инструменты для генерации и валидации идей, а также глубокого анализа рынка.',
    tools: [
      { name: 'НейроТЗ', desc: 'Генерация технических заданий на базе ИИ', url: 'https://example.com/neurotz' },
      { name: 'Y Combinator Startup School', desc: 'Бесплатные ресурсы и курсы для фаундеров', url: 'https://www.startupschool.org/' },
      { name: 'OpenAI API', desc: 'API для доступа к моделям GPT, DALL-E и другим', url: 'https://openai.com/api/' },
    ]
  },
  {
    name: 'Проектирование и Разработка',
    icon: '🛠️',
    description: 'No-code платформы и AI-помощники для создания прототипов и MVP.',
    tools: [
      { name: 'Bubble', desc: 'Визуальное программирование без кода для веб-приложений', url: 'https://bubble.io/' },
      { name: 'Figma AI', desc: 'ИИ-плагины для ускорения дизайна и создания макетов', url: 'https://www.figma.com/community/search?resource_type=plugins&query=AI' },
      { name: 'Vibecoding', desc: 'AI-генерация кода и фронтенда по описанию', url: 'https://example.com/vibecoding' },
    ]
  },
  {
    name: 'Маркетинг и Продажи',
    icon: '📣',
    description: 'Инструменты для продвижения продукта, создания контента и привлечения клиентов.',
    tools: [
      { name: 'Midjourney', desc: 'Генерация изображений для маркетинга и рекламы', url: 'https://www.midjourney.com/' },
      { name: 'Content AI', desc: 'ИИ-помощник для создания текстов, статей и постов', url: 'https://example.com/content-ai' },
      { name: 'Яндекс Директ', desc: 'Платформа для контекстной и таргетированной рекламы', url: 'https://direct.yandex.ru/' },
    ]
  },
  {
    name: 'Финансы и Право',
    icon: '💰',
    description: 'Сервисы для управления финансами, юридического оформления и защиты бизнеса.',
    tools: [
      { name: 'Тинькофф Бизнес', desc: 'Банковские услуги и сервисы для малого и среднего бизнеса', url: 'https://www.tinkoff.ru/business/' },
      { name: 'Doczilla', desc: 'Автоматизация создания юридических документов', url: 'https://doczilla.pro/' },
      { name: 'Фингуру', desc: 'Бухгалтерский аутсорсинг и финансовый учет', url: 'https://finguru.ru/' },
    ]
  },
];

const ToolsView: React.FC<ToolsViewProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-[600] bg-black/60 backdrop-blur-sm flex items-center justify-center p-8">
      <div className="bg-white w-full max-w-5xl h-full max-h-[90vh] rounded-[3rem] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in duration-300">
        <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div>
            <h2 className="text-2xl font-black text-brand-dark uppercase tracking-tight">База инструментов</h2>
            <p className="text-sm text-slate-500 font-medium">Полезные AI-сервисы для твоего проекта</p>
          </div>
          <button onClick={onClose} className="w-12 h-12 rounded-2xl bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-50 transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-12 space-y-12">
          {TOOL_CATEGORIES.map(category => (
            <div key={category.name} className="space-y-6">
              <div className="flex items-center gap-4">
                <span className="text-4xl">{category.icon}</span>
                <div>
                  <h3 className="text-xl font-black text-brand-dark uppercase tracking-wide">{category.name}</h3>
                  <p className="text-sm text-slate-500 font-medium">{category.description}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {category.tools.map(tool => (
                  <a 
                    key={tool.name} 
                    href={tool.url} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm hover:border-brand-orange hover:shadow-lg transition-all flex flex-col justify-between group"
                  >
                    <div>
                      <h4 className="text-md font-black text-brand-dark mb-2 group-hover:text-brand-orange transition-colors">{tool.name}</h4>
                      <p className="text-sm text-slate-600 font-medium leading-relaxed mb-4">{tool.desc}</p>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-slate-400 group-hover:text-brand-dark transition-colors">
                      Перейти
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ToolsView;
