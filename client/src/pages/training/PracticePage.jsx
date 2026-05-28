import React, { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useTheme } from "../../contexts/ThemeContext";
import { useToast } from "../../contexts/ToastContext";
import { loadTrainingSettings } from "../../components/common/TrainingSettings";
import TrainingSettingsModal from "../../components/common/TrainingSettingsModal";
import KeyboardShortcutsModal from "../../components/common/KeyboardShortcutsModal";
import { trainingApi } from "../../features/training/api/trainingApi";
import { mediaApi } from "../../features/media";
import {
  textToSpeech,
  getTtsAudioUrl,
} from "../../features/speech/api/speechApi";
import PageShell from "../../components/layout/PageShell";
import {
  faArrowLeft,
  faCheck,
  faXmark,
  faVolumeHigh,
  faRotateRight,
  faTrophy,
  faSpinner,
  faLayerGroup,
  faGear,
  faKeyboard,
} from "../../utils/icons";

export default function PracticePage() {
  const { setId } = useParams();
  const navigate = useNavigate();
  const { currentTheme } = useTheme();
  const toast = useToast();

  const [cards, setCards] = useState([]);
  const [queue, setQueue] = useState([]);
  const [knewCount, setKnewCount] = useState(0);
  const [didntKnowCount, setDidntKnowCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [finished, setFinished] = useState(false);
  const [ttsLoading, setTtsLoading] = useState(false);
  // eslint-disable-next-line no-unused-vars
  const [ttsPlaying, setTtsPlaying] = useState(false);

  // Training session
  const [trainingSessionId, setTrainingSessionId] = useState(null);

  // Визуальные карточки
  const [visualCards, setVisualCards] = useState([]);
  const [isAnimating, setIsAnimating] = useState(false);

  // Swipe
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartTime, setDragStartTime] = useState(0);
  const startXRef = useRef(0);
  const hasMovedRef = useRef(false);

  // Keyboard shortcuts hint - по умолчанию скрыта
  const [showKeyboardHint, setShowKeyboardHint] = useState(false);
  
  // Флаг воспроизведения TTS для блокировки переворота
  const [isTtsPlaying, setIsTtsPlaying] = useState(false);
  
  // Отслеживание уже озвученных сторон карточек
  const [playedSides, setPlayedSides] = useState(new Set());
  
  // Ref для управления аудио объектом
  const currentAudioRef = useRef(null);

  // Функция для принудительной остановки текущего TTS (должна быть определена первой!)
  const stopTTS = useCallback(() => {
    console.log("🛑 Остановка TTS");
    
    // Останавливаем Audio
    if (currentAudioRef.current) {
      try {
        currentAudioRef.current.pause();
        currentAudioRef.current.src = "";
        currentAudioRef.current.load(); // Сбрасываем загрузку
      } catch (err) {
        console.warn("⚠️ Ошибка при остановке Audio:", err.message);
      }
      currentAudioRef.current = null;
    }
    
    // Очищаем SpeechSynthesis на всякий случай (если что-то осталось от старых вызовов)
    if (window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
        console.log("✅ SpeechSynthesis очищен");
      } catch (err) {
        console.warn("⚠️ Ошибка при очистке SpeechSynthesis:", err.message);
      }
    }
    
    setIsTtsPlaying(false);
    setTtsPlaying(false);
  }, []);

  const SWIPE_THRESHOLD = 60;
  const MAX_DRAG = 150;

  // Настройки тренировки из localStorage - реактивные
  const [trainingSettings, setTrainingSettings] = useState(loadTrainingSettings());

  // Обновляем настройки при изменении в модалке
  useEffect(() => {
    const handleStorageChange = () => {
      console.log("🔄 Настройки тренировки изменены:", loadTrainingSettings());
      setTrainingSettings(loadTrainingSettings());
    };

    window.addEventListener('storage', handleStorageChange);
    // Также слушаем кастомное событие для обновления внутри приложения
    window.addEventListener('trainingSettingsChanged', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('trainingSettingsChanged', handleStorageChange);
    };
  });
  
  // Очистка TTS при размонтировании компонента (не зависит от stopTTS)
  useEffect(() => {
    return () => {
      console.log("🧹 Очистка TTS при размонтировании");
      
      // Прямая очистка без зависимости от useCallback
      if (currentAudioRef.current) {
        try {
          currentAudioRef.current.pause();
          currentAudioRef.current.src = "";
        } catch (err) {
          // Игнорируем ошибки при cleanup
        }
        currentAudioRef.current = null;
      }
      
      if (window.speechSynthesis) {
        try {
          window.speechSynthesis.cancel();
        } catch (err) {
          // Игнорируем ошибки при cleanup
        }
      }
      
      console.log("✅ TTS полностью очищен при размонтировании");
    };
  }, []); // Пустой массив зависимостей - выполняется только при размонтировании

  const loadCards = useCallback(async () => {
    try {
      // Создаём TrainingSession для статистики (не критично — можно пропустить)
      try {
        const sessionResponse = await trainingApi.createSession({
          card_set_id: parseInt(setId),
          mode: "practice",
        });
        setTrainingSessionId(sessionResponse.data.id);
      } catch (sessionError) {
        console.warn(
          "Could not create training session for practice:",
          sessionError,
        );
        // Продолжаем без session — статистика не сохранится, но тренировка заработает
      }

      const response = await trainingApi.createPracticeSession(setId);
      let cardsData = response.data.cards;
      
      // Shuffle если включено в настройках
      if (trainingSettings.shuffleCards) {
        cardsData = [...cardsData].sort(() => Math.random() - 0.5);
      }
      
      if (!cardsData || cardsData.length === 0) {
        navigate(-1);
        return;
      }
      
      // Отладка: проверяем языки в карточках
      console.log("========== ЗАГРУЗКА КАРТОЧЕК ==========");
      console.log("Всего карточек:", cardsData.length);
      cardsData.forEach((c, idx) => {
        console.log(`\n[КАРТОЧКА ${idx + 1}]`);
        console.log("  ID:", c.id);
        console.log("  FRONT:");
        console.log("    - lang:", c.front_lang, `(type: ${typeof c.front_lang})`);
        console.log("    - text:", c.front?.substring(0, 50));
        console.log("  BACK:");
        console.log("    - lang:", c.back_lang, `(type: ${typeof c.back_lang})`);
        console.log("    - text:", c.back?.substring(0, 50));
        console.log("  Полный объект:", JSON.stringify({
          id: c.id,
          front_lang: c.front_lang,
          back_lang: c.back_lang,
          front: c.front?.substring(0, 30),
          back: c.back?.substring(0, 30)
        }, null, 2));
      });
      
      // Проверка доступных голосов для SpeechSynthesis
      if (window.speechSynthesis) {
        const voices = window.speechSynthesis.getVoices();
        console.log("\nДоступные голоса SpeechSynthesis:", voices.map(v => ({
          name: v.name,
          lang: v.lang,
          default: v.default
        })));
      }
      console.log("========== КОНЕЦ ЗАГРУЗКИ КАРТОЧЕК ==========\n");
      
      setCards(cardsData);
      const initialQueue = cardsData.map((c) => c.id);
      setQueue(initialQueue);

      setVisualCards([
        {
          id: Date.now(),
          cardId: initialQueue[0],
          isFlipped: false,
          flipAnimating: false,
          dragOffset: 0,
          swipeDirection: null,
        },
      ]);
      
      // Авто-чтение первой карточки (лицевая сторона) при загрузке
      // ВАЖНО: Не делаем авто-чтение при загрузке, чтобы избежать блокировки браузера
      // Пользователь должен сначала взаимодействовать со страницей
      if (trainingSettings.autoReadTTS && cardsData.length > 0) {
        const firstCard = cardsData[0];
        if (firstCard?.front) {
          console.log("========== ПЕРВАЯ КАРТОЧКА ЗАГРУЖЕНА ==========");
          console.log("Card ID:", firstCard.id);
          console.log("Front lang:", firstCard.front_lang, `(type: ${typeof firstCard.front_lang})`);
          console.log("Front text:", firstCard.front?.substring(0, 50));
          console.log("⚠️ Авто-чтение отложено до первого взаимодействия пользователя");
          console.log("========== КОНЕЦ ==========\n");
          
          // Отмечаем как played, но НЕ читаем автоматически
          setPlayedSides(prev => new Set([...prev, `${firstCard.id}_front`]));
        }
      }
    } catch (error) {
      console.error("Error loading practice:", error);
      const status = error.response?.status;
      const detail = error.response?.data?.detail;
      if (status === 404) {
        toast.error(
          `Эндпоинт не найден (404). Проверьте что бэкенд запущен с последними изменениями. ${detail || error.message}`,
        );
      } else if (status === 401) {
        toast.error("Сессия истекла. Войдите заново.");
        navigate("/auth/login");
      } else {
        toast.error(`Ошибка загрузки практики: ${detail || error.message}`);
      }
      navigate(-1);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setId, navigate]); // trainingSettings и toast стабильны

  useEffect(() => {
    loadCards();
  }, [loadCards]);

  // Keyboard shortcuts handler
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Игнорируем если модалки открыты или поле ввода активно
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      
      const currentCard = visualCards[visualCards.length - 1];
      if (finished || !currentCard) return;

      switch(e.key) {
        case ' ':
        case 'Enter':
          e.preventDefault();
          if (!currentCard.isFlipped) {
            handleFlip();
          }
          break;
        case 'ArrowRight':
          e.preventDefault();
          if (currentCard.isFlipped && !isAnimating) {
            handleSwipeAction('right');
          }
          break;
        case 'ArrowLeft':
          e.preventDefault();
          if (currentCard.isFlipped && !isAnimating) {
            handleSwipeAction('left');
          }
          break;
        case 'Escape':
          e.preventDefault();
          navigate(-1);
          break;
        case '?':
          e.preventDefault();
          setShowKeyboardHint(prev => !prev);
          break;
        default:
          // Игнорируем другие клавиши
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished, visualCards, isAnimating, navigate]);

  // Авто-чтение первой карточки при загрузке (если включено в настройках)
  useEffect(() => {
    if (cards.length > 0 && visualCards.length > 0 && trainingSettings.autoReadTTS && trainingSettings.playFront) {
      const firstCard = cards[0];
      const sideKey = `${firstCard.id}_front`;
      
      // Проверяем, что сторона еще не была озвучена
      if (!playedSides.has(sideKey) && firstCard?.front) {
        console.log("🔊 Авто-чтение первой карточки FRONT при загрузке");
        setPlayedSides(prev => new Set([...prev, sideKey]));
        
        // Небольшая задержка для уверенности, что страница загружена
        setTimeout(() => {
          handleTTS(firstCard.front, firstCard.front_lang || "ru", true);
        }, 500);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards.length, visualCards.length]);

  const currentVisualCard = visualCards[visualCards.length - 1];
  const currentCard = cards.find((c) => c.id === currentVisualCard?.cardId);
  const totalCards = cards.length;
  const remaining = queue.length;
  // Считаем только карточки, которые были отвечены правильно (ушли из очереди навсегда)
  const answered = knewCount;
  const progress = totalCards > 0 ? Math.min((answered / totalCards) * 100, 100) : 0;

  const handleFlip = useCallback(() => {
    // Блокируем переворот если идет анимация
    if (!currentVisualCard || isAnimating) return;
    
    // ПРИНУДИТЕЛЬНАЯ остановка TTS перед переворотом (как при выходе из сессии)
    console.log("🛑 ПРИНУДИТЕЛЬНАЯ остановка TTS перед переворотом");
    stopTTS();

    if (trainingSettings.flipAnimation) {
      setVisualCards((prev) => {
        const last = prev[prev.length - 1];
        if (!last) return prev;
        return prev.map((vc, i) =>
          i === prev.length - 1 ? { ...vc, flipAnimating: true } : vc,
        );
      });
      setTimeout(() => {
        setVisualCards((prev) => {
          const last = prev[prev.length - 1];
          if (!last) return prev;
          
          // Определяем новое состояние isFlipped
          const newIsFlipped = !last.isFlipped;
          
          // Авто-чтение при перевороте карточки (только если сторона еще не была озвучена)
          if (trainingSettings.autoReadTTS) {
            const card = cards.find((c) => c.id === last.cardId);
            if (card) {
              console.log("===== HANDLEFLIP ОТЛАДКА =====");
              console.log("Card ID:", card.id);
              console.log("last.isFlipped (старое значение):", last.isFlipped);
              console.log("newIsFlipped (новое значение):", newIsFlipped);
              console.log("autoReadTTS включен:", trainingSettings.autoReadTTS);
              console.log("Сторона для чтения:", newIsFlipped ? 'BACK' : 'FRONT');
              
              if (newIsFlipped) {
                console.log("BACK lang:", card.back_lang, `(type: ${typeof card.back_lang})`);
                console.log("BACK text:", card.back?.substring(0, 50));
              } else {
                console.log("FRONT lang:", card.front_lang, `(type: ${typeof card.front_lang})`);
                console.log("FRONT text:", card.front?.substring(0, 50));
              }
              
              // Создаем уникальный ключ для стороны карточки
              const sideKey = `${card.id}_${newIsFlipped ? 'back' : 'front'}`;
              console.log("Side key:", sideKey);
              console.log("Already played?", playedSides.has(sideKey));
              
              // Проверяем, была ли эта сторона уже озвучена
              if (!playedSides.has(sideKey)) {
                // Если переворачиваем на обратную сторону - читаем back
                if (!last.isFlipped && card?.back) {
                  const langToUse = card.back_lang || "es"; // Fallback на испанский если язык не определен
                  console.log(">>> Используемый язык для BACK:", langToUse);
                  console.log(">>> Вызываем handleTTS для BACK");
                  // Отмечаем как озвученную
                  setPlayedSides(prev => new Set([...prev, sideKey]));
                  handleTTS(card.back, langToUse, true);
                }
                // Если переворачиваем на лицевую сторону - читаем front
                else if (last.isFlipped && card?.front) {
                  const langToUse = card.front_lang || "es"; // Fallback на испанский если язык не определен
                  console.log(">>> Используемый язык для FRONT:", langToUse);
                  console.log(">>> Вызываем handleTTS для FRONT");
                  // Отмечаем как озвученную
                  setPlayedSides(prev => new Set([...prev, sideKey]));
                  handleTTS(card.front, langToUse, true);
                }
              } else {
                console.log(">>> Сторона уже была озвучена, пропускаем");
              }
              console.log("===== КОНЕЦ HANDLEFLIP ОТЛАДКИ =====\n");
            }
          } else {
            console.log("⚠️ autoReadTTS выключен, пропускаем авто-чтение");
          }
          
          return prev.map((vc, i) =>
            i === prev.length - 1
              ? { ...vc, isFlipped: newIsFlipped, flipAnimating: false }
              : vc,
          );
        });
      }, 250);
    } else {
      setVisualCards((prev) => {
        const last = prev[prev.length - 1];
        if (!last) return prev;
        
        // Определяем новое состояние isFlipped
        const newIsFlipped = !last.isFlipped;
        
        // Авто-чтение при перевороте карточки (без анимации)
        if (trainingSettings.autoReadTTS) {
          const card = cards.find((c) => c.id === last.cardId);
          if (card) {
            console.log("===== HANDLEFLIP (NO ANIM) ОТЛАДКА =====");
            console.log("Card ID:", card.id);
            console.log("last.isFlipped (старое значение):", last.isFlipped);
            console.log("newIsFlipped (новое значение):", newIsFlipped);
            console.log("autoReadTTS включен:", trainingSettings.autoReadTTS);
            console.log("Сторона для чтения:", newIsFlipped ? 'BACK' : 'FRONT');
            
            if (newIsFlipped) {
              console.log("BACK lang:", card.back_lang, `(type: ${typeof card.back_lang})`);
              console.log("BACK text:", card.back?.substring(0, 50));
            } else {
              console.log("FRONT lang:", card.front_lang, `(type: ${typeof card.front_lang})`);
              console.log("FRONT text:", card.front?.substring(0, 50));
            }
            
            // Создаем уникальный ключ для стороны карточки
            const sideKey = `${card.id}_${newIsFlipped ? 'back' : 'front'}`;
            console.log("Side key:", sideKey);
            console.log("Already played?", playedSides.has(sideKey));
            
            // Проверяем, была ли эта сторона уже озвучена
            if (!playedSides.has(sideKey)) {
              // Если переворачиваем на обратную сторону - читаем back
              if (!last.isFlipped && card?.back) {
                const langToUse = card.back_lang || "es";
                console.log(">>> Используемый язык для BACK (no anim):", langToUse);
                console.log(">>> Вызываем handleTTS для BACK (no anim)");
                setPlayedSides(prev => new Set([...prev, sideKey]));
                handleTTS(card.back, langToUse, true);
              }
              // Если переворачиваем на лицевую сторону - читаем front
              else if (last.isFlipped && card?.front) {
                const langToUse = card.front_lang || "es";
                console.log(">>> Используемый язык для FRONT (no anim):", langToUse);
                console.log(">>> Вызываем handleTTS для FRONT (no anim)");
                setPlayedSides(prev => new Set([...prev, sideKey]));
                handleTTS(card.front, langToUse, true);
              }
            } else {
              console.log(">>> Сторона уже была озвучена, пропускаем");
            }
            console.log("===== КОНЕЦ HANDLEFLIP (NO ANIM) ОТЛАДКИ =====\n");
          }
        } else {
          console.log("⚠️ autoReadTTS выключен (no anim), пропускаем авто-чтение");
        }
        
        return prev.map((vc, i) =>
          i === prev.length - 1 ? { ...vc, isFlipped: newIsFlipped } : vc,
        );
      });
    }
  }, [currentVisualCard, isAnimating, trainingSettings.flipAnimation, trainingSettings.autoReadTTS, cards, playedSides, stopTTS]);

  const handlePointerDown = (e) => {
    if (finished || isAnimating || !currentVisualCard) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    startXRef.current = clientX;
    setDragStartTime(Date.now());
    hasMovedRef.current = false;
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const diff = clientX - startXRef.current;

    if (Math.abs(diff) > 5) {
      hasMovedRef.current = true;
    }

    const clamped = Math.max(-MAX_DRAG, Math.min(MAX_DRAG, diff));
    setDragOffset(clamped);
    setVisualCards((prev) => {
      const last = prev[prev.length - 1];
      if (!last) return prev;
      return prev.map((vc, i) =>
        i === prev.length - 1 ? { ...vc, dragOffset: clamped } : vc,
      );
    });
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);

    const elapsed = Date.now() - dragStartTime;
    const isClick = !hasMovedRef.current && elapsed < 300;

    // Если перетащили достаточно далеко - свайп
    if (Math.abs(dragOffset) > SWIPE_THRESHOLD) {
      const direction = dragOffset > 0 ? "right" : "left";
      
      // Если карточка не перевернута - сначала переворачиваем, потом свайпаем
      if (!currentVisualCard?.isFlipped) {
        // Сохраняем текущий текст перед переворотом
        const currentText = currentVisualCard.isFlipped ? currentCard.back : currentCard.front;
        
        setVisualCards((prev) => {
          const last = prev[prev.length - 1];
          if (!last) return prev;
          return prev.map((vc, i) =>
            i === prev.length - 1 ? { 
              ...vc, 
              isFlipped: true,
              swipeText: currentText // Сохраняем текст для отображения во время свайпа
            } : vc,
          );
        });
        
        // Ждем завершения анимации переворота, затем свайпаем
        setTimeout(() => {
          handleSwipeAction(direction);
        }, 200);
      } else {
        // Карточка уже перевернута - сразу свайпаем
        handleSwipeAction(direction);
      }
      return;
    }

    // Если это был клик или малое движение - просто переворачиваем (всегда, даже при TTS)
    if (isClick || Math.abs(dragOffset) < 10) {
      handleFlip();
      setDragOffset(0);
      setVisualCards((prev) => {
        const last = prev[prev.length - 1];
        if (!last) return prev;
        return prev.map((vc, i) =>
          i === prev.length - 1 ? { ...vc, dragOffset: 0 } : vc,
        );
      });
      return;
    }

    // Возврат на место при недостаточном свайпе
    setDragOffset(0);
    setVisualCards((prev) => {
      const last = prev[prev.length - 1];
      if (!last) return prev;
      return prev.map((vc, i) =>
        i === prev.length - 1 ? { ...vc, dragOffset: 0 } : vc,
      );
    });
  };

  const handleSwipeAction = useCallback(
    async (direction) => {
      if (isAnimating || !currentVisualCard) return;
      setIsAnimating(true);

      const exitingCardId = currentVisualCard.id;
      const exitingCardCardId = currentVisualCard.cardId;
      const knew = direction === "right";

      if (knew) {
        setKnewCount((prev) => prev + 1);
      } else {
        setDidntKnowCount((prev) => prev + 1);
      }

      // Отправляем ответ на сервер для статистики
      if (trainingSessionId) {
        try {
          await trainingApi.submitAnswer(trainingSessionId, "", knew);
        } catch (error) {
          console.error("Error submitting practice answer:", error);
        }
      }

      const exitOffset = direction === "right" ? 500 : -500;
      setDragOffset(exitOffset);
      setVisualCards((prev) => {
        const last = prev[prev.length - 1];
        if (!last) return prev;
        return prev.map((vc, i) =>
          i === prev.length - 1
            ? { ...vc, dragOffset: exitOffset, swipeDirection: direction }
            : vc,
        );
      });

      setTimeout(() => {
        setVisualCards((prev) => prev.filter((vc) => vc.id !== exitingCardId));

        const newQueue = knew
          ? queue.filter((id) => id !== exitingCardCardId)
          : [
              ...queue.filter((id) => id !== exitingCardCardId),
              exitingCardCardId,
            ];

        if (newQueue.length === 0) {
          // Завершаем тренировку
          setFinished(true);
          if (trainingSessionId) {
            trainingApi
              .completeSession(trainingSessionId)
              .then(() => {
                window.dispatchEvent(new Event("trainingCompleted"));
              })
              .catch((err) =>
                console.error("Error completing practice session:", err),
              );
          }
        } else {
          setVisualCards((prev) => [
            ...prev,
            {
              id: Date.now(),
              cardId: newQueue[0],
              isFlipped: false,
              flipAnimating: false,
              dragOffset: 0,
              swipeDirection: null,
            },
          ]);
          setQueue(newQueue);

          // Авто-чтение лицевой стороны новой карточки (если включено в настройках)
          if (trainingSettings.autoReadTTS) {
            const newCard = cards.find((c) => c.id === newQueue[0]);
            if (newCard?.front) {
              const sideKey = `${newCard.id}_front`;
              // Проверяем, была ли эта сторона уже озвучена
              if (!playedSides.has(sideKey)) {
                setTimeout(() => {
                  console.log("🔄 Авто-чтение новой карточки FRONT после свайпа:", {
                    cardId: newCard.id,
                    lang: newCard.front_lang,
                    text: newCard.front?.substring(0, 50)
                  });
                  setPlayedSides(prev => new Set([...prev, sideKey]));
                  handleTTS(newCard.front, newCard.front_lang || "es", true);
                }, 800); // Увеличенная задержка для полной подготовки аудио (300ms анимация + 500ms буфер)
              } else {
                console.log("⚠️ Сторона front уже была озвучена, пропускаем");
              }
            }
          }
        }

        setDragOffset(0);
        setIsAnimating(false);
        
        // Останавливаем TTS при переходе к следующей карточке
        stopTTS();
      }, trainingSettings.swipeAnimation ? 300 : 0);
    },
    [isAnimating, currentVisualCard, queue, trainingSessionId, trainingSettings.swipeAnimation, stopTTS],
  );

  const handleTTS = async (text, lang = "ru", autoPlay = false) => {
    if (!text?.trim()) return;
    
    // Сначала останавливаем предыдущее воспроизведение
    stopTTS();
    
    // Дополнительная защита: очищаем очередь SpeechSynthesis
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      console.log("🧹 Очередь SpeechSynthesis очищена перед новым воспроизведением");
    }
    
    // Отладка: проверяем ВСЕ параметры
    console.log("========== TTS ВЫЗОВ ==========");
    console.log("1. Входные параметры:", { 
      lang, 
      langType: typeof lang,
      autoPlay,
      textLength: text.length,
      textPreview: text.substring(0, 50) 
    });
    
    setTtsLoading(true);

    return new Promise((resolve) => {
      textToSpeech(text, lang)
        .then(async (result) => {
          console.log("3. Ответ от TTS API:", result);
          console.log("4. audio_url:", result.audio_url);

          // ИСПОЛЬЗУЕМ ТОЛЬКО СЕРВЕРНЫЙ TTS - никаких fallback'ов на browser-synthesis
          if (result.audio_url === "browser-synthesis") {
            console.warn("⚠️ Сервер вернул browser-synthesis, но мы его НЕ используем");
            setTtsLoading(false);
            setIsTtsPlaying(false);
            setTtsPlaying(false);
            resolve();
            return;
          }

          // Используем аудио файл с сервера (как в TextToSpeechButton)
          const url = getTtsAudioUrl(result.audio_url);
          console.log("5. Audio URL:", url);
          
          // Проверяем, что URL корректный
          if (!url || url === "") {
            console.error("❌ Пустой URL!");
            setTtsLoading(false);
            resolve();
            return;
          }
          
          const audio = new Audio();
          currentAudioRef.current = audio;
          
          // Устанавливаем обработчики ДО установки src
          audio.onended = () => {
            console.log("7. Audio воспроизведение завершено");
            currentAudioRef.current = null;
            setTtsPlaying(false);
            setIsTtsPlaying(false);
            setTtsLoading(false);
            resolve();
          };
          
          audio.onerror = (err) => {
            console.error("8. Audio error:", err);
            currentAudioRef.current = null;
            setTtsPlaying(false);
            setIsTtsPlaying(false);
            setTtsLoading(false);
            resolve();
          };
          
          setIsTtsPlaying(true);
          setTtsPlaying(true);
          
          // Устанавливаем src и загружаем
          audio.src = url;
          audio.load();
          
          // Для авто-воспроизведения ловим ошибку autoplay
          if (autoPlay) {
            setTimeout(async () => {
              try {
                await audio.play();
                console.log("14. Autoplay успешен");
                setTtsLoading(false);
              } catch (err) {
                console.warn("14. Autoplay заблокирован:", err.message);
                
                if (err.name === 'NotAllowedError' || err.message.includes("user didn't interact")) {
                  console.log("15. ⚠️ Браузер блокирует автовоспроизведение");
                  
                  currentAudioRef.current = null;
                  setTtsPlaying(false);
                  setIsTtsPlaying(false);
                  setTtsLoading(false);
                  resolve();
                  return;
                }
                
                currentAudioRef.current = null;
                setTtsPlaying(false);
                setIsTtsPlaying(false);
                setTtsLoading(false);
                resolve();
              }
            }, 200);
          } else {
            // Ручное воспроизведение по кнопке
            setTtsLoading(false);
            resolve();
          }
        })
        .catch((error) => {
          console.error("Ошибка TTS:", error);
          setTtsLoading(false);
          setIsTtsPlaying(false);
          setTtsPlaying(false);
          resolve();
        });
    });
  };

  const handleRestart = () => {
    // Сначала останавливаем текущее воспроизведение
    stopTTS();
    
    let newQueue = cards.map((c) => c.id);
    
    // Перемешиваем карточки если включено в настройках
    if (trainingSettings.shuffleCards) {
      newQueue = [...newQueue].sort(() => Math.random() - 0.5);
    }
    
    setQueue(newQueue);
    setKnewCount(0);
    setDidntKnowCount(0);
    setFinished(false);
    setPlayedSides(new Set()); // Сбрасываем отслеживание озвученных сторон
    setDragOffset(0);
    setIsAnimating(false);

    setVisualCards([
      {
        id: Date.now(),
        cardId: newQueue[0],
        isFlipped: false,
        flipAnimating: false,
        dragOffset: 0,
        swipeDirection: null,
        swipeText: undefined,
      },
    ]);
  };

  if (loading) {
    return (
      <PageShell currentTheme={currentTheme}>
        <div
          style={{
            textAlign: "center",
            padding: "40px",
            color: currentTheme.text,
          }}
        >
          Загрузка практики...
        </div>
      </PageShell>
    );
  }

  if (finished) {
    const accuracy =
      knewCount + didntKnowCount > 0
        ? Math.round((knewCount / (knewCount + didntKnowCount)) * 100)
        : 0;

    return (
      <PageShell currentTheme={currentTheme}>
        <div style={styles.finishContainer}>
          <div
            style={{ ...styles.finishCard, background: currentTheme.surface }}
          >
            <FontAwesomeIcon icon={faTrophy} style={styles.finishIcon} />
            <h2 style={{ color: currentTheme.text, margin: "16px 0 8px" }}>
              Практика завершена!
            </h2>
            <p
              style={{ color: currentTheme.textSecondary, margin: "0 0 24px" }}
            >
              Вы прошли все карточки
            </p>

            <div style={styles.finishStats}>
              <div style={styles.finishStat}>
                <span style={{ ...styles.finishStatValue, color: "#27ae60" }}>
                  {knewCount}
                </span>
                <span style={styles.finishStatLabel}>Помню</span>
              </div>
              <div style={styles.finishStat}>
                <span style={{ ...styles.finishStatValue, color: "#e74c3c" }}>
                  {didntKnowCount}
                </span>
                <span style={styles.finishStatLabel}>Не помню</span>
              </div>
              <div style={styles.finishStat}>
                <span
                  style={{
                    ...styles.finishStatValue,
                    color: currentTheme.primary,
                  }}
                >
                  {accuracy}%
                </span>
                <span style={styles.finishStatLabel}>Точность</span>
              </div>
            </div>

            <div style={styles.finishActions}>
              <button
                onClick={handleRestart}
                style={{
                  ...styles.finishBtn,
                  background: currentTheme.primary,
                }}
              >
                <FontAwesomeIcon
                  icon={faRotateRight}
                  style={{ marginRight: "6px" }}
                />
                Пройти снова
              </button>
              <button
                onClick={() => navigate(-1)}
                style={{
                  ...styles.finishBtn,
                  background: currentTheme.backgroundSecondary,
                  color: currentTheme.text,
                }}
              >
                <FontAwesomeIcon
                  icon={faArrowLeft}
                  style={{ marginRight: "6px" }}
                />
                Назад
              </button>
            </div>
          </div>
        </div>
      </PageShell>
    );
  }

  if (!currentCard || !currentVisualCard) return null;

  const displayText = currentVisualCard.isFlipped
    ? currentCard.back
    : currentCard.front;

  return (
    <PageShell currentTheme={currentTheme}>
      <div style={styles.container}>
        {/* Шапка */}
        <div style={styles.header}>
          <button onClick={() => navigate(-1)} style={styles.backBtn}>
            <FontAwesomeIcon icon={faArrowLeft} />
          </button>

          <div style={styles.progressInfo}>
            <div style={styles.progressRow}>
              <FontAwesomeIcon
                icon={faLayerGroup}
                style={styles.progressIcon}
              />
              <span style={styles.progressText}>
                {answered} / {totalCards}
              </span>
            </div>
            <div style={styles.progressBar}>
              <div
                style={{
                  ...styles.progressFill,
                  width: `${progress}%`,
                  background: currentTheme.primary,
                }}
              />
            </div>
          </div>

          <div style={styles.headerRight}>
            <button
              onClick={() => setShowKeyboardHint(!showKeyboardHint)}
              style={{
                ...styles.headerIconBtn,
                background: showKeyboardHint ? currentTheme.primary : `${currentTheme.primary}15`,
                color: showKeyboardHint ? "#fff" : currentTheme.primary,
              }}
              title={showKeyboardHint ? "Скрыть подсказки" : "Показать подсказки"}
            >
              <FontAwesomeIcon icon={faKeyboard} />
            </button>
            <button
              onClick={() => {
                const lang = currentVisualCard.isFlipped
                  ? (currentCard.back_lang || "es")
                  : (currentCard.front_lang || "es");
                const text = currentVisualCard.isFlipped
                  ? currentCard.back
                  : currentCard.front;
                console.log("Кнопка TTS нажата:", { 
                  isFlipped: currentVisualCard.isFlipped,
                  lang, 
                  front_lang: currentCard.front_lang,
                  back_lang: currentCard.back_lang,
                  text: text?.substring(0, 50) 
                });
                handleTTS(text, lang);
              }}
              disabled={ttsLoading || isTtsPlaying}
              style={{
                ...styles.headerIconBtn,
                background: isTtsPlaying ? currentTheme.success : `${currentTheme.primary}15`,
                color: isTtsPlaying ? "#fff" : currentTheme.primary,
              }}
              title="Озвучить текст"
            >
              <FontAwesomeIcon icon={ttsLoading || isTtsPlaying ? faSpinner : faVolumeHigh} spin={ttsLoading || isTtsPlaying} />
            </button>
            <TrainingSettingsModal
              mode="practice"
              currentTheme={currentTheme}
              trigger={
                <button
                  style={{
                    ...styles.headerIconBtn,
                    background: `${currentTheme.primary}15`,
                    color: currentTheme.primary,
                  }}
                  title="Настройки тренировки"
                >
                  <FontAwesomeIcon icon={faGear} />
                </button>
              }
            />
            <span style={styles.scoreKnew}>{knewCount}</span>
            <span style={styles.scoreDidntKnow}>{didntKnowCount}</span>
          </div>
        </div>

        {/* Область карточки */}
        <div
          style={styles.cardArea}
          onTouchStart={handlePointerDown}
          onTouchMove={handlePointerMove}
          onTouchEnd={handlePointerUp}
          onMouseDown={handlePointerDown}
          onMouseMove={isDragging ? handlePointerMove : undefined}
          onMouseUp={handlePointerUp}
          onMouseLeave={isDragging ? handlePointerUp : undefined}
        >
          {visualCards.map((vc, index) => {
            const card = cards.find((c) => c.id === vc.cardId);
            if (!card) return null;

            const isTop = index === visualCards.length - 1;
            // Используем сохраненный текст при свайпе, иначе вычисляем по isFlipped
            const text = vc.swipeText || (vc.isFlipped ? card.back : card.front);
            const img = vc.isFlipped ? card.back_image : card.front_image;
            const aud = vc.isFlipped ? card.back_audio : card.front_audio;

            const bg = isTop
              ? vc.swipeDirection === "right"
                ? `rgba(39,174,96,${Math.min(Math.abs(vc.dragOffset) / 200, 0.2)})`
                : vc.swipeDirection === "left"
                  ? `rgba(231,76,60,${Math.min(Math.abs(vc.dragOffset) / 200, 0.2)})`
                  : "#fff"
              : "#f0f0f0";

            const transform =
              trainingSettings.flipAnimation && vc.flipAnimating
                ? `translateX(${vc.dragOffset}px) rotateY(90deg)`
                : `translateX(${vc.dragOffset}px) rotateY(0deg)`;

            const opacity = isTop
              ? Math.abs(vc.dragOffset) > 30
                ? Math.max(0, 1 - Math.abs(vc.dragOffset) / 350)
                : 1
              : isAnimating
                ? 1
                : 0.5;

            const style = isTop
              ? {
                  ...styles.card,
                  transform,
                  opacity,
                  transition: isDragging
                    ? "none"
                    : "transform 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94), opacity 0.3s ease",
                  background: bg,
                  zIndex: 2,
                  cursor: isDragging ? "grabbing" : "pointer",
                }
              : {
                  ...styles.card,
                  transform: "translateY(15px) scale(0.96)",
                  opacity: isAnimating ? 1 : 0.4,
                  transition: "transform 0.3s ease, opacity 0.3s ease",
                  background: "#f0f0f0",
                  zIndex: 1,
                  pointerEvents: "none",
                };

            return (
              <div key={vc.id} style={style}>
                <div style={styles.cardText}>{text}</div>
                {img && (
                  <img
                    src={mediaApi.getMediaUrl(img)}
                    alt=""
                    style={styles.cardImage}
                  />
                )}
                {aud && (trainingSettings.playFront || trainingSettings.playBack) && (
                  <audio
                    controls
                    src={mediaApi.getMediaUrl(aud)}
                    style={styles.cardAudio}
                  />
                )}
                {isTop && (
                  <div style={styles.hint}>
                    {vc.isFlipped
                      ? "← Не помню · Помню →"
                      : "Нажмите, чтобы увидеть ответ"}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Кнопки */}
        <div style={styles.buttonsRow}>
          <button
            onClick={() => handleSwipeAction("left")}
            disabled={isAnimating}
            style={{
              ...styles.actionBtn,
              background: "#e74c3c",
              opacity: isAnimating ? 0.5 : 1,
            }}
          >
            <FontAwesomeIcon icon={faXmark} style={{ marginRight: "8px" }} />
            Не помню
          </button>
          <button
            onClick={() => handleSwipeAction("right")}
            disabled={isAnimating}
            style={{
              ...styles.actionBtn,
              background: "#27ae60",
              opacity: isAnimating ? 0.5 : 1,
            }}
          >
            <FontAwesomeIcon icon={faCheck} style={{ marginRight: "8px" }} />
            Помню
          </button>
        </div>

        {/* Keyboard shortcuts modal */}
        <KeyboardShortcutsModal
          open={showKeyboardHint}
          onClose={() => setShowKeyboardHint(false)}
          currentTheme={currentTheme}
        />
      </div>
    </PageShell>
  );
}

const styles = {
  container: {
    maxWidth: "700px",
    margin: "0 auto",
    padding: "20px 0",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: "24px",
    padding: "0 4px",
    gap: "12px",
    flexWrap: "wrap",
  },
  backBtn: {
    width: "40px",
    height: "40px",
    border: "none",
    borderRadius: "10px",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "16px",
    fontWeight: "600",
  },
  progressInfo: {
    flex: 1,
    margin: "0 12px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "6px",
    minWidth: "150px",
  },
  progressRow: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  progressIcon: {
    fontSize: "14px",
  },
  progressText: {
    fontSize: "14px",
    fontWeight: "600",
  },
  progressBar: {
    width: "100%",
    height: "8px",
    borderRadius: "4px",
    overflow: "hidden",
    background: "rgba(0,0,0,0.08)",
  },
  progressFill: {
    height: "100%",
    borderRadius: "4px",
    transition: "width 0.3s ease",
    backgroundImage: "linear-gradient(90deg, rgba(255,255,255,0.3) 0%, transparent 100%)",
  },
  headerRight: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    flexWrap: "wrap",
  },
  headerIconBtn: {
    width: "36px",
    height: "36px",
    border: "none",
    borderRadius: "10px",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "15px",
    fontWeight: "600",
  },
  cardTtsBtn: {
    position: "absolute",
    bottom: "10px",
    right: "10px",
    width: "34px",
    height: "34px",
    border: "none",
    borderRadius: "50%",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "14px",
    fontWeight: "600",
    zIndex: 10,
  },
  scoreKnew: {
    padding: "6px 12px",
    borderRadius: "12px",
    fontSize: "14px",
    fontWeight: "700",
  },
  scoreDidntKnow: {
    padding: "6px 12px",
    borderRadius: "12px",
    fontSize: "14px",
    fontWeight: "700",
  },
  cardArea: {
    position: "relative",
    minHeight: "280px",
    marginBottom: "16px",
    borderRadius: "16px",
    userSelect: "none",
    touchAction: "pan-y",
  },
  card: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    borderRadius: "16px",
    border: "3px solid var(--nt-border, #e0e0e0)",
    minHeight: "280px",
    padding: "24px 28px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    boxSizing: "border-box",
    willChange: "transform, opacity",
    transformStyle: "preserve-3d",
    perspective: "1000px",
  },
  cardText: {
    fontSize: "22px",
    fontWeight: "600",
    textAlign: "center",
    lineHeight: "1.5",
    wordBreak: "break-word",
  },
  cardImage: {
    maxWidth: "100%",
    maxHeight: "120px",
    borderRadius: "10px",
    marginTop: "12px",
  },
  cardAudio: {
    width: "100%",
    maxWidth: "280px",
    marginTop: "12px",
    height: "36px",
  },
  hint: {
    marginTop: "14px",
    fontSize: "13px",
    fontWeight: "500",
  },
  buttonsRow: {
    display: "flex",
    gap: "14px",
    marginBottom: "16px",
  },
  actionBtn: {
    flex: 1,
    padding: "16px",
    border: "none",
    borderRadius: "12px",
    color: "#fff",
    fontSize: "16px",
    fontWeight: "700",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "opacity 0.2s",
  },
  finishContainer: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    minHeight: "calc(100vh - 160px)",
    padding: "20px",
  },
  finishCard: {
    padding: "40px",
    borderRadius: "20px",
    textAlign: "center",
    maxWidth: "500px",
    width: "100%",
    border: `3px solid var(--nt-border, #e0e0e0)`,
    boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
  },
  finishIcon: {
    fontSize: "64px",
    marginBottom: "20px",
    color: "#f1c40f",
  },
  finishStats: {
    display: "flex",
    justifyContent: "center",
    gap: "28px",
    marginBottom: "32px",
  },
  finishStat: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "6px",
  },
  finishStatValue: {
    fontSize: "36px",
    fontWeight: "bold",
  },
  finishStatLabel: {
    fontSize: "13px",
    fontWeight: "600",
    color: "#666",
  },
  finishActions: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  finishBtn: {
    padding: "14px 20px",
    border: "none",
    borderRadius: "12px",
    fontSize: "16px",
    fontWeight: "700",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
};