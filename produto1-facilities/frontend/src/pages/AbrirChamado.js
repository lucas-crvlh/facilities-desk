import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api/api';

const AUDIO_TYPES = [
  { mimeType: 'audio/webm;codecs=opus', extension: 'webm' },
  { mimeType: 'audio/webm', extension: 'webm' },
  { mimeType: 'audio/mp4;codecs=mp4a.40.2', extension: 'mp4' },
  { mimeType: 'audio/mp4', extension: 'mp4' },
  { mimeType: 'audio/mpeg', extension: 'mp3' },
  { mimeType: 'audio/ogg;codecs=opus', extension: 'ogg' },
  { mimeType: 'audio/ogg', extension: 'ogg' },
];

const MAX_ANEXOS = 5;
const TIPOS_ANEXO = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const ACCEPT_ANEXOS = TIPOS_ANEXO.join(',');

function AbrirChamado() {
  const { qr_id }  = useParams();
  const [ambiente, setAmbiente]   = useState(null);
  const [loading, setLoading]     = useState(true);
  const [enviando, setEnviando]   = useState(false);
  const [sucesso, setSucesso]     = useState(null);
  const [erro, setErro]           = useState('');
  const [erroVoz, setErroVoz]     = useState('');
  const [gravando, setGravando]   = useState(false);
  const [transcrevendo, setTranscrevendo] = useState(false);
  const [anexos, setAnexos]       = useState([]);
  const [erroAnexos, setErroAnexos] = useState('');
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);

  const [form, setForm] = useState({
    titulo: '',
    descricao: '',
    nome_solicitante: '',
    email_solicitante: '',
  });

  useEffect(() => { carregarAmbiente(); }, [qr_id]);

  const carregarAmbiente = async () => {
    try {
      const res = await api.get(`/ambientes/${qr_id}`);
      setAmbiente(res.data);
    } catch {
      setErro('Não foi possível localizar este ambiente. Verifique o QR Code ou tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const anexarTranscricao = (texto) => {
    setForm((atual) => {
      const descricaoAtual = atual.descricao.trimEnd();
      const separador = descricaoAtual ? '\n' : '';
      return { ...atual, descricao: `${descricaoAtual}${separador}${texto}` };
    });
  };

  const pararStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const transcreverAudio = async (audioBlob) => {
    setTranscrevendo(true);
    setErroVoz('');

    try {
      const formData = new FormData();
      const extensao = audioBlob.type.includes('mp4') ? 'mp4'
        : audioBlob.type.includes('mpeg') ? 'mp3'
          : audioBlob.type.includes('ogg') ? 'ogg'
            : 'webm';
      formData.append('audio', audioBlob, `gravacao.${extensao}`);
      const res = await api.post('/chamados/transcrever-audio', formData);
      const texto = (res.data?.texto || '').trim();

      if (!texto) {
        setErroVoz('Não foi possível identificar fala no áudio. Tente novamente ou digite manualmente.');
        return;
      }

      anexarTranscricao(texto);
    } catch (error) {
      const detalhe = error.response?.data?.detail;
      const mensagem = typeof detalhe === 'string' ? detalhe :
        'Transcrição indisponível no momento. Você pode digitar a descrição manualmente.';
      setErroVoz(mensagem);
    } finally {
      setTranscrevendo(false);
    }
  };

  const iniciarGravacao = async () => {
    setErroVoz('');

    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setErroVoz('Não foi possível iniciar a gravação. Você pode digitar a descrição manualmente.');
      return;
    }

    const audioType = AUDIO_TYPES.find(({ mimeType }) => (
      window.MediaRecorder.isTypeSupported(mimeType)
    ));

    if (!audioType) {
      setErroVoz('Não foi possível iniciar a gravação. Você pode digitar a descrição manualmente.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      audioChunksRef.current = [];

      const recorder = new MediaRecorder(stream, { mimeType: audioType.mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      recorder.onstop = () => {
        pararStream();
        const audioBlob = new Blob(audioChunksRef.current, { type: audioType.mimeType });
        audioChunksRef.current = [];
        transcreverAudio(audioBlob);
      };

      recorder.start();
      setGravando(true);
    } catch {
      pararStream();
      setErroVoz('Não foi possível acessar o microfone. Verifique a permissão ou digite manualmente.');
    }
  };

  const pararGravacao = () => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    setGravando(false);
  };

  const alternarGravacao = () => {
    if (gravando) pararGravacao();
    else iniciarGravacao();
  };

  const handleAnexos = (e) => {
    const arquivos = Array.from(e.target.files || []);
    setErroAnexos('');

    if (arquivos.length > MAX_ANEXOS) {
      setAnexos([]);
      e.target.value = '';
      setErroAnexos('Envie no máximo 5 anexos por chamado.');
      return;
    }

    const arquivoInvalido = arquivos.find((arquivo) => !TIPOS_ANEXO.includes(arquivo.type));
    if (arquivoInvalido) {
      setAnexos([]);
      e.target.value = '';
      setErroAnexos('Arquivo inválido. Envie apenas JPG, PNG, WEBP ou PDF.');
      return;
    }

    setAnexos(arquivos);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setErro('');
    try {
      const formData = new FormData();
      formData.append('qr_id', qr_id);
      Object.entries(form).forEach(([k, v]) => formData.append(k, v));
      anexos.forEach((anexo) => formData.append('anexos', anexo));
      const res = await api.post('/chamados/', formData);
      setSucesso(res.data);
    } catch (error) {
      setErro(error.response?.data?.detail || 'Erro ao registrar chamado. Tente novamente.');
    } finally {
      setEnviando(false);
    }
  };

  const resetForm = () => {
    setSucesso(null);
    setAnexos([]);
    setErroAnexos('');
    setErroVoz('');
    setForm({ titulo: '', descricao: '', nome_solicitante: '', email_solicitante: '' });
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-500">Carregando ambiente...</p>
    </div>
  );

  if (erro && !ambiente) return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow p-8 text-center max-w-sm w-full">
        <p className="text-4xl font-bold text-red-500 mb-4">!</p>
        <p className="text-red-600 font-semibold">{erro}</p>
      </div>
    </div>
  );

  if (sucesso) return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-sm w-full">
        <p className="text-sm font-semibold text-green-700 bg-green-50 rounded-full px-3 py-1 inline-block mb-4">Enviado</p>
        <h2 className="text-2xl font-bold text-[#1a1a2e] mb-2">Chamado enviado com sucesso</h2>
        <p className="text-3xl font-bold text-green-600 mb-4">#{sucesso.numero_chamado}</p>
        <div className="bg-blue-50 rounded-xl px-4 py-3 text-sm text-blue-700 text-left mb-6">
          <p className="font-semibold mb-1">O que acontece agora?</p>
          <p>Nossa equipe já foi notificada e vai analisar o problema em breve.</p>
          <p className="mt-2">
            Você receberá atualizações automáticas em{' '}
            <span className="font-semibold">{form.email_solicitante}</span>.
            Não é necessário responder os e-mails.
          </p>
        </div>
        <button
          onClick={resetForm}
          className="w-full bg-[#1a1a2e] text-white py-4 rounded-xl font-semibold text-base hover:bg-[#2a2a4e] transition"
        >
          Abrir Novo Chamado
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-100 px-4 py-6">

      <div className="flex items-center gap-3 mb-6">
        <img src={require('../logo.png')} alt="Elus" className="w-10 h-10 rounded-xl" />
        <div>
          <h1 className="text-lg font-bold text-[#1a1a2e]">Abrir chamado</h1>
          <p className="text-xs text-gray-500">Informe o problema encontrado neste ambiente.</p>
        </div>
      </div>

      {ambiente && (
        <div className="bg-blue-50 text-blue-700 rounded-xl px-4 py-3 text-sm mb-5 flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide">Ambiente</span>
          <span className="font-semibold">{ambiente.nome}</span>
          {ambiente.localizacao && (
            <span className="text-blue-500">- {ambiente.localizacao}</span>
          )}
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm p-5">
        <form onSubmit={handleSubmit} className="space-y-4">

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Seu nome *</label>
            <input
              name="nome_solicitante"
              value={form.nome_solicitante}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
              placeholder="João Silva"
              autoComplete="name"
              required
            />
          </div>

          {/* E-mail agora obrigatório */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              E-mail *
            </label>
            <input
              name="email_solicitante"
              value={form.email_solicitante}
              onChange={handleChange}
              type="email"
              inputMode="email"
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
              placeholder="joao@empresa.com"
              autoComplete="email"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Informe o motivo do chamado *</label>
            <input
              name="titulo"
              value={form.titulo}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
              placeholder="Ex: Ar-condicionado não funciona"
              required
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-3 mb-1">
              <label className="block text-sm font-semibold text-gray-700">
                Detalhes *
              </label>
            </div>
            <textarea
              name="descricao"
              value={form.descricao}
              onChange={handleChange}
              rows={3}
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#1a1a2e] resize-none"
              placeholder="Descreva o problema com mais detalhes..."
              required
            />
            <div className="mt-2 flex items-center justify-between gap-3 rounded-xl bg-gray-50 px-3 py-2">
              <p className="text-xs font-medium text-gray-600">
                Gravação de voz disponível
              </p>
              <button
                type="button"
                onClick={alternarGravacao}
                disabled={transcrevendo || enviando}
                aria-label={gravando ? 'Parar gravação' : 'Iniciar gravação'}
                title={gravando ? 'Parar gravação' : 'Iniciar gravação'}
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition disabled:opacity-60 ${
                  gravando
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : 'bg-[#1a1a2e] text-white hover:bg-[#2a2a4e]'
                }`}
              >
                {gravando ? (
                  <span className="h-3.5 w-3.5 rounded-[3px] bg-current" />
                ) : (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Z" />
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                    <path d="M12 19v3" />
                    <path d="M8 22h8" />
                  </svg>
                )}
              </button>
            </div>
            {transcrevendo && <p className="text-xs text-gray-500 mt-1">Transcrevendo...</p>}
            {erroVoz && <p className="text-xs text-red-500 mt-1">{erroVoz}</p>}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Anexos{' '}
              <span className="font-normal text-gray-400 text-xs">(opcional, até 5)</span>
            </label>
            <input
              type="file"
              accept={ACCEPT_ANEXOS}
              multiple
              onChange={handleAnexos}
              className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-gray-100 file:text-gray-700 file:font-semibold hover:file:bg-gray-200"
            />
            <p className="text-xs text-gray-400 mt-1">Formatos aceitos: JPG, PNG, WEBP e PDF.</p>
            {erroAnexos && <p className="text-xs text-red-500 mt-1">{erroAnexos}</p>}
            {anexos.length > 0 && (
              <div className="text-xs text-green-600 mt-1 space-y-0.5">
                {anexos.map((anexo) => (
                  <p key={`${anexo.name}-${anexo.lastModified}`}>{anexo.name}</p>
                ))}
              </div>
            )}
          </div>

          {erro && <p className="text-red-500 text-sm text-center">{erro}</p>}

          <button
            type="submit"
            disabled={enviando || transcrevendo || gravando}
            className="w-full bg-[#1a1a2e] text-white py-4 rounded-xl font-semibold text-base hover:bg-[#2a2a4e] transition disabled:opacity-60"
          >
            {enviando ? 'Enviando...' : transcrevendo || gravando ? 'Aguarde...' : 'Enviar chamado'}
          </button>

        </form>
      </div>
    </div>
  );
}

export default AbrirChamado;
