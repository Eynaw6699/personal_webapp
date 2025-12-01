import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaInstagram, FaEnvelope, FaPhone, FaUser, FaCalendarAlt, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import './index.css';

// Dynamically load images from src/assets/images
const images = import.meta.glob('./assets/images/*.{png,jpg,jpeg,webp}', { eager: true, query: '?url', import: 'default' });

const CAKES = Object.keys(images).map((path) => {
  const filename = path.split('/').pop();
  const nameWithExt = filename.split('.')[0];
  const name = nameWithExt.replace(/_/g, ' ');

  return {
    id: name,
    name: name,
    description: 'Delicious homemade cake.',
    image: images[path],
    color: 'from-indigo-500 to-purple-500'
  };
});

// Fallback if no images found
if (CAKES.length === 0) {
  //
  CAKES.push(
    {
      id: 'Chocolate Fudge',
      name: 'Chocolate Fudge',
      description: 'Rich, dark chocolate layers with fudge frosting.',
      image: '/images/chocolate_fudge.png',
      color: 'from-amber-900 to-amber-700'
    },
    {
      id: 'Strawberry Shortcake',
      name: 'Strawberry Shortcake',
      description: 'Light sponge with fresh strawberries and cream.',
      image: '/images/strawberry_shortcake.png',
      color: 'from-pink-500 to-rose-400'
    },
    {
      id: 'Vanilla Bean',
      name: 'Vanilla Bean',
      description: 'Classic vanilla cake with real vanilla bean specks.',
      image: '/images/vanilla_bean.png',
      color: 'from-yellow-200 to-amber-100'
    }
  );
}

function App() {
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(0);
  const [formData, setFormData] = useState({
    cake_menu: CAKES[0].id,
    collection_date: '',
    name: '',
    instagram: '',
    email: '',
    phone: ''
  });
  const [status, setStatus] = useState({ sold_out: false, remaining: 10 });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchStatus();
  }, []);

  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/status');
      const data = await res.json();
      setStatus(data);
    } catch (error) {
      console.error("Failed to fetch status", error);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const nextStep = () => {
    if (step < 3) {
      setDirection(1);
      setStep(step + 1);
    }
  };

  const prevStep = () => {
    if (step > 1) {
      setDirection(-1);
      setStep(step - 1);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const res = await fetch('/api/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      const data = await res.json();

      if (res.ok) {
        setMessage('Booking Successful! Check your email.');
        fetchStatus();
        setStep(4); // Success step
      } else {
        setMessage(data.detail || 'Booking failed.');
        if (data.detail === 'Sold Out') {
          setStatus({ ...status, sold_out: true });
        }
      }
    } catch (error) {
      setMessage('An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const variants = {
    enter: (direction) => ({
      x: direction > 0 ? 1000 : -1000,
      opacity: 0
    }),
    center: {
      zIndex: 1,
      x: 0,
      opacity: 1
    },
    exit: (direction) => ({
      zIndex: 0,
      x: direction < 0 ? 1000 : -1000,
      opacity: 0
    })
  };

  if (status.sold_out) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
        <div className="bg-white p-8 rounded-xl shadow-lg max-w-md w-full text-center">
          <h1 className="text-3xl font-bold text-red-500 mb-4">Sold Out</h1>
          <p className="text-gray-600">Sorry, all 10 spots have been booked for this session.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8 flex justify-center overflow-hidden">
      <div className="max-w-2xl w-full space-y-8">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-gray-900">
            Cake Booking
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            {status.remaining} spots remaining
          </p>

          {/* Progress Bar */}
          <div className="mt-4 flex justify-center space-x-2">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className={`h-2 w-16 rounded-full transition-colors duration-300 ${step >= i ? 'bg-indigo-600' : 'bg-gray-200'}`}
              />
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="relative min-h-[500px]">
          <AnimatePresence initial={false} custom={direction} mode="wait">

            {/* Step 1: Cake Selection (Carousel) */}
            {step === 1 && (
              <motion.div
                key="step1"
                custom={direction}
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{
                  x: { type: "spring", stiffness: 300, damping: 30 },
                  opacity: { duration: 0.2 }
                }}
                className="absolute w-full"
              >
                <h3 className="text-xl font-semibold text-gray-800 mb-4 text-center">Choose Your Cake</h3>
                <div className="flex overflow-x-auto pb-4 space-x-4 snap-x snap-mandatory justify-start md:justify-center">
                  {CAKES.map((cake) => (
                    <div
                      key={cake.id}
                      onClick={() => setFormData({ ...formData, cake_menu: cake.id })}
                      className={`snap-center shrink-0 w-64 bg-white rounded-xl shadow-lg overflow-hidden cursor-pointer transform transition-all duration-200 border-2 ${formData.cake_menu === cake.id ? 'border-indigo-500 scale-105 ring-2 ring-indigo-200' : 'border-transparent hover:scale-105'}`}
                    >
                      <div className={`h-40 w-full bg-gradient-to-br ${cake.color} flex items-center justify-center`}>
                        {/* Placeholder for Image */}
                        <img
                          src={cake.image}
                          alt={cake.name}
                          className="h-full w-full object-cover"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = "https://placehold.co/400x300?text=Cake+Image"; // Fallback
                          }}
                        />
                      </div>
                      <div className="p-4">
                        <h4 className="font-bold text-lg text-gray-800">{cake.name}</h4>
                        <p className="text-sm text-gray-500 mt-1">{cake.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-8 flex justify-end">
                  <button
                    type="button"
                    onClick={nextStep}
                    className="flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                  >
                    Next <FaChevronRight className="ml-2" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* Step 2: Collection Date */}
            {step === 2 && (
              <motion.div
                key="step2"
                custom={direction}
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{
                  x: { type: "spring", stiffness: 300, damping: 30 },
                  opacity: { duration: 0.2 }
                }}
                className="absolute w-full bg-white p-8 rounded-xl shadow-md"
              >
                <h3 className="text-xl font-semibold text-gray-800 mb-6 flex items-center">
                  <FaCalendarAlt className="mr-2 text-indigo-500" /> Collection Details
                </h3>

                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Select Date & Time</label>
                  <input
                    type="datetime-local"
                    name="collection_date"
                    required
                    value={formData.collection_date}
                    onChange={handleChange}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                  />
                </div>

                <div className="flex justify-between mt-8">
                  <button
                    type="button"
                    onClick={prevStep}
                    className="flex items-center px-4 py-2 border border-gray-300 text-base font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                  >
                    <FaChevronLeft className="mr-2" /> Back
                  </button>
                  <button
                    type="button"
                    onClick={nextStep}
                    disabled={!formData.collection_date}
                    className={`flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white ${!formData.collection_date ? 'bg-gray-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700'}`}
                  >
                    Next <FaChevronRight className="ml-2" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* Step 3: Personal Details */}
            {step === 3 && (
              <motion.div
                key="step3"
                custom={direction}
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{
                  x: { type: "spring", stiffness: 300, damping: 30 },
                  opacity: { duration: 0.2 }
                }}
                className="absolute w-full bg-white p-8 rounded-xl shadow-md"
              >
                <h3 className="text-xl font-semibold text-gray-800 mb-6 flex items-center">
                  <FaUser className="mr-2 text-indigo-500" /> Your Details
                </h3>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <FaUser className="text-gray-400" />
                      </div>
                      <input
                        type="text"
                        name="name"
                        required
                        value={formData.name}
                        onChange={handleChange}
                        className="pl-10 w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 outline-none"
                        placeholder="John Doe"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Instagram Handle</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <FaInstagram className="text-gray-400" />
                      </div>
                      <input
                        type="text"
                        name="instagram"
                        required
                        value={formData.instagram}
                        onChange={handleChange}
                        className="pl-10 w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 outline-none"
                        placeholder="@username"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <FaEnvelope className="text-gray-400" />
                      </div>
                      <input
                        type="email"
                        name="email"
                        required
                        value={formData.email}
                        onChange={handleChange}
                        className="pl-10 w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 outline-none"
                        placeholder="john@example.com"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <FaPhone className="text-gray-400" />
                      </div>
                      <input
                        type="tel"
                        name="phone"
                        required
                        value={formData.phone}
                        onChange={handleChange}
                        className="pl-10 w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 outline-none"
                        placeholder="+65 9123 4567"
                      />
                    </div>
                    <p className="mt-1 text-xs text-red-500">
                      Must be the same number linked to your Singapore PayNow.
                    </p>
                  </div>
                </div>

                <div className="flex justify-between mt-8">
                  <button
                    type="button"
                    onClick={prevStep}
                    className="flex items-center px-4 py-2 border border-gray-300 text-base font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                  >
                    <FaChevronLeft className="mr-2" /> Back
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className={`flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white ${loading ? 'bg-indigo-400' : 'bg-indigo-600 hover:bg-indigo-700'} focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500`}
                  >
                    {loading ? 'Booking...' : 'Submit Booking'}
                  </button>
                </div>
              </motion.div>
            )}

            {/* Step 4: Success Message */}
            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="absolute w-full bg-white p-8 rounded-xl shadow-md text-center"
              >
                <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
                  <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Booking Confirmed!</h3>
                <p className="text-gray-600 mb-6">
                  Thank you, {formData.name}. We have received your booking for {formData.cake_menu}.
                </p>
                <p className="text-sm text-gray-500">
                  Please check your email ({formData.email}) for payment instructions.
                </p>
                <button
                  onClick={() => {
                    setStep(1);
                    setFormData({
                      cake_menu: CAKES[0].id,
                      collection_date: '',
                      name: '',
                      instagram: '',
                      email: '',
                      phone: ''
                    });
                  }}
                  className="mt-6 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-indigo-700 bg-indigo-100 hover:bg-indigo-200"
                >
                  Book Another
                </button>
              </motion.div>
            )}

          </AnimatePresence>
        </form>
      </div>
    </div>
  );
}

export default App;
