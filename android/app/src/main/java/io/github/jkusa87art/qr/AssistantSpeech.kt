package io.github.jkusa87art.qr

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import java.util.Locale

/** Local-only native adapter. All public methods run on the activity's main thread. */
internal class AssistantSpeech(
    private val activity: Activity,
    private val allowed: () -> Boolean,
    private val emit: (String, String, String) -> Unit,
    private val microphoneRequest: Int
) {
    private val handler = Handler(Looper.getMainLooper())
    private val langs = setOf("en-US","pl-PL","de-DE","fr-FR","es-ES","it-IT","pt-PT","nl-NL","cs-CZ","sk-SK","uk-UA","ru-RU","tr-TR","zh-CN")
    private val validId = Regex("[a-zA-Z0-9-]{1,128}")
    private var active: String? = null
    private var recognizer: SpeechRecognizer? = null
    private var tts: TextToSpeech? = null
    private var timer: Runnable? = null

    private fun valid(id: String, lang: String) = validId.matches(id) && lang in langs && allowed()
    private fun reset() {
        active = null
        timer?.let(handler::removeCallbacks); timer = null
        recognizer?.let { try { it.cancel(); it.destroy() } catch (_: Exception) {} }; recognizer = null
        tts?.let { try { it.stop(); it.shutdown() } catch (_: Exception) {} }; tts = null
    }
    fun stop(id: String) { if (active == id) reset() }
    fun stopAll() { val id = active; reset(); if (id != null) emit(id,"done","") }
    private fun begin(id: String) {
        stopAll(); active = id
        timer = Runnable { finish(id,"error") }.also { handler.postDelayed(it,30_000) }
    }
    private fun finish(id: String,event: String,text: String = "") {
        if (active != id) return
        reset(); emit(id,event,text)
    }
    fun listen(id: String,lang: String) {
        if (!valid(id,lang)) { emit(id,"unavailable",""); return }
        val localAvailable = try { Build.VERSION.SDK_INT >= 31 && SpeechRecognizer.isOnDeviceRecognitionAvailable(activity) } catch (_: Exception) { false }
        if (!localAvailable) { emit(id,"unavailable",""); return }
        if (activity.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            emit(id,"permission","")
            // Never begin recording automatically after the permission dialog.
            try { activity.requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO),microphoneRequest) } catch (_: Exception) {}
            return
        }
        begin(id)
        try {
            val r = SpeechRecognizer.createOnDeviceSpeechRecognizer(activity)
            recognizer = r
            r.setRecognitionListener(object : RecognitionListener {
                override fun onReadyForSpeech(params: Bundle?) { if (active == id) emit(id,"listening","") }
                override fun onBeginningOfSpeech() {}
                override fun onRmsChanged(rmsdB: Float) {}
                override fun onBufferReceived(buffer: ByteArray?) {}
                override fun onEndOfSpeech() {}
                override fun onError(error: Int) {
                    finish(id,when(error) {
                        SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "permission"
                        SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED, SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE -> "unavailable"
                        else -> "error"
                    })
                }
                override fun onResults(results: Bundle?) {
                    val text = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()
                    if (text.isNullOrBlank() || text.length > 1024) finish(id,"error") else finish(id,"transcript",text)
                }
                override fun onPartialResults(partialResults: Bundle?) {}
                override fun onEvent(eventType: Int, params: Bundle?) {}
            })
            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE,lang)
                putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE,true)
                putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS,false)
                putExtra(RecognizerIntent.EXTRA_MAX_RESULTS,1)
            }
            r.startListening(intent)
        } catch (_: Exception) { finish(id,"error") }
    }
    fun speak(id: String,lang: String,text: String) {
        if (!valid(id,lang) || text.isBlank() || text.length > 1024) { emit(id,"unavailable",""); return }
        begin(id)
        try {
            tts = TextToSpeech(activity) { status -> handler.post {
                if (active != id) return@post
                val engine = tts
                if (status != TextToSpeech.SUCCESS || engine == null || !allowed()) { finish(id,"unavailable"); return@post }
                try {
                    val wanted = Locale.forLanguageTag(lang)
                    // Do not call setLanguage or setVoice for an uninstalled or network voice.
                    val voices = engine.voices.orEmpty().filter { !it.isNetworkConnectionRequired &&
                        it.locale.language == wanted.language &&
                        !it.features.orEmpty().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED) }
                    val voice = voices.firstOrNull { it.locale == wanted } ?: voices.firstOrNull()
                    if (voice == null || engine.setVoice(voice) != TextToSpeech.SUCCESS ||
                        engine.voice?.name != voice.name || engine.voice?.isNetworkConnectionRequired != false) {
                        finish(id,"unavailable"); return@post
                    }
                    engine.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                        override fun onStart(utteranceId: String?) { handler.post { if (active == id && utteranceId == id) emit(id,"speaking","") } }
                        override fun onDone(utteranceId: String?) { handler.post { if (utteranceId == id) finish(id,"done") } }
                        @Deprecated("Deprecated in Java")
                        override fun onError(utteranceId: String?) { handler.post { if (utteranceId == id) finish(id,"error") } }
                    })
                    if (engine.speak(text,TextToSpeech.QUEUE_FLUSH,null,id) != TextToSpeech.SUCCESS) finish(id,"error")
                } catch (_: Exception) { finish(id,"error") }
            } }
        } catch (_: Exception) { finish(id,"error") }
    }
}
