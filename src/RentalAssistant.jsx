import { useState } from 'react';
import { supabase } from './supabase';

const exampleQuestions = [
  'What camera would be good for a weekend trip?',
  'Show me affordable electronics for a short project.',
  'What should I consider before renting a bike?',
];

function isRecommendation(value) {
  return value &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.category === 'string' &&
    typeof value.description === 'string' &&
    Number.isFinite(Number(value.price_per_day)) &&
    Number(value.price_per_day) >= 0 &&
    value.availability_status === 'available';
}

function getFriendlyError(error) {
  const status = error?.context?.status ?? error?.status;
  if (status === 401) {
    return {
      message: 'Your sign-in may have expired. Please sign in again and retry.',
      needsLogin: true,
    };
  }

  return {
    message: 'The assistant is having trouble right now. Please try again in a moment.',
    needsLogin: false,
  };
}

function RentalAssistant({ user, onLogin }) {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function sendQuestion(event, suggestedQuestion) {
    event?.preventDefault();
    const submittedQuestion = (suggestedQuestion ?? question).trim();
    if (!user || !submittedQuestion || loading) return;

    setQuestion('');
    setError(null);
    setLoading(true);
    setMessages((current) => [...current, {
      id: crypto.randomUUID(),
      role: 'user',
      text: submittedQuestion,
    }]);

    try {
      const { data, error: invokeError } = await supabase.functions.invoke(
        'rental-assistant',
        { body: { question: submittedQuestion } },
      );

      if (invokeError) throw invokeError;
      if (!data || typeof data.answer !== 'string' || !Array.isArray(data.recommendations)) {
        throw new Error('Invalid assistant response');
      }

      const seenIds = new Set();
      const recommendations = data.recommendations
        .filter((product) => {
          if (!isRecommendation(product) || seenIds.has(product.id)) return false;
          seenIds.add(product.id);
          return true;
        })
        .slice(0, 3);
      setMessages((current) => [...current, {
        id: crypto.randomUUID(),
        role: 'assistant',
        text: data.answer.trim() || 'Here are some options to explore.',
        recommendations,
      }]);
    } catch (invokeError) {
      setError(getFriendlyError(invokeError));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rental-assistant" id="rental-assistant" aria-labelledby="rental-assistant-title">
      <div className="rental-assistant-heading">
        <p className="tagline">A LITTLE HELP FINDING THE RIGHT RENTAL</p>
        <h2 id="rental-assistant-title">Ask the RentLoop assistant</h2>
        <p>Get ideas and recommendations from the available RentLoop catalog.</p>
      </div>

      {!user ? (
        <div className="assistant-login-prompt">
          <div className="assistant-sparkle" aria-hidden="true">✦</div>
          <h3>Sign in to chat with the assistant</h3>
          <p>Your account lets the assistant securely find available rentals for you.</p>
          <button type="button" className="rent-btn" onClick={onLogin}>Login / Register</button>
        </div>
      ) : (
        <div className="assistant-chat">
          <div className="assistant-chat-header">
            <span className="assistant-status-dot" aria-hidden="true" />
            <div>
              <strong>RentLoop Assistant</strong>
              <span>Here to help you find a rental</span>
            </div>
          </div>

          <div className="assistant-messages" aria-live="polite" aria-relevant="additions">
            {messages.length === 0 ? (
              <div className="assistant-empty-state">
                <div className="assistant-sparkle" aria-hidden="true">✦</div>
                <h3>What are you looking to rent?</h3>
                <p>Ask a question, or start with one of these:</p>
                <div className="assistant-examples">
                  {exampleQuestions.map((example) => (
                    <button
                      type="button"
                      key={example}
                      disabled={loading}
                      onClick={() => setQuestion(example)}
                    >
                      {example}
                    </button>
                  ))}
                </div>
              </div>
            ) : messages.map((message) => (
              <article className={`assistant-message ${message.role}`} key={message.id}>
                <p className="assistant-message-label">{message.role === 'user' ? 'You' : 'RentLoop Assistant'}</p>
                <p className="assistant-message-text">{message.text}</p>
                {message.recommendations?.length > 0 && (
                  <div className="assistant-recommendations">
                    {message.recommendations.map((product) => (
                      <div className="assistant-product-card" key={product.id}>
                        <div className="assistant-product-topline">
                          <span className="product-category">{product.category}</span>
                          <span className="assistant-available">Available</span>
                        </div>
                        <h4>{product.name}</h4>
                        <p>{product.description || 'No description provided.'}</p>
                        <div className="assistant-product-price">
                          ₹{Number(product.price_per_day).toLocaleString('en-IN')}
                          <span> / day</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            ))}
            {loading && (
              <div className="assistant-loading" role="status">
                <span className="assistant-spinner" aria-hidden="true" />
                <span>Finding helpful options...</span>
              </div>
            )}
          </div>

          {error && (
            <div className="assistant-error" role="alert">
              <span>{error.message}</span>
              {error.needsLogin && <button type="button" onClick={onLogin}>Sign in again</button>}
            </div>
          )}

          <form className="assistant-composer" onSubmit={sendQuestion}>
            <label className="visually-hidden" htmlFor="assistant-question">Your rental question</label>
            <textarea
              id="assistant-question"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Ask about rentals..."
              maxLength={1200}
              rows={2}
              disabled={loading}
            />
            <button type="submit" className="rent-btn" disabled={loading || !question.trim()}>
              {loading ? 'Sending...' : 'Send'}
            </button>
          </form>
          <p className="assistant-footnote">Product details are shown from the current available catalog.</p>
        </div>
      )}
    </section>
  );
}

export default RentalAssistant;
