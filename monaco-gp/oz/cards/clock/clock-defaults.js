





































































;(function () {

  
  const WIDGETS = {
    time: true, 'date-row': true, forecast: true,
    weather: true,
    feels: true, humidity: true, dewpoint: false, wind: false, gusts: true,
    rain: true, 'hourly-rain': true, 'precip-total': true, 'snow-depth': true,
    uv: false, 'uv-peak': false,
    aqi: true, pm25: false, pm10: false, ozone: false, dust: false,
    pressure: false, visibility: true, cloudcover: true,
    solar: true, lunar: true, 'sun-arc': true, 'moon-phase': true,
    timetools: false, timetravel: false,
  }



  
  const ORDER = {
    'order-left':  ['feels', 'gusts', 'rain', 'hourly-rain',
                    'precip-total', 'snow-depth', 'humidity', 'aqi'],
    'order-bars':  ['date-row', 'time', 'forecast'],
    'order-right': ['weather', 'solar', 'sun-arc', 'lunar',
                    'moon-phase', 'visibility', 'cloudcover'],
  }


  const DEFAULTS = {
    'clock-widgets':      JSON.stringify(WIDGETS),
    'clock-widget-order': JSON.stringify(ORDER),
    'clock-headlines':    JSON.stringify({ bars: [
      { name: 'news',  every: 12,  mode: 'global', feeds: ['bbc', 'quotes'] },
      { name: 'humor', every: 30,  mode: 'global', feeds: ['jokes', 'xkcd'] },
      { name: 'peace', every: 120, mode: 'global', feeds: ['koans', 'meditations'] },
    ] }),
    'clock-theme':        'flip',
    'scale-clock':        '0.7',
  }

  
  for (const [key, val] of Object.entries(DEFAULTS))
    if (localStorage.getItem(key) === null) localStorage.setItem(key, val)

})()
