const BASE_API = 'https://api.truckyapp.com'
const HEADERS = { headers: { 'User-Agent': 'koishi-plugin-tmp-bot' } }
const { logRequestSuccess, logRequestError } = require('../util/requestLog')

// City centers from TruckersMP's ETS2 1.62 map location data.
const ICELAND_CITIES = [
  ['Akureyri', -62492, -105115],
  ['Blönduós', -65888, -106401],
  ['Borgarnes', -72460, -102736],
  ['Egilsstaðir', -55318, -98653],
  ['Höfn í Hornafirði', -58974, -93631],
  ['Hólmavík', -68253, -107846],
  ['Húsavík', -59172, -107447],
  ['Ísafjörður', -71429, -112830],
  ['Keflavík', -77000, -99614],
  ['Ólafsvík', -76455, -106133],
  ['Patreksfjörður', -76211, -111386],
  ['Reykjavík', -73763, -99867],
  ['Selfoss', -71169, -97018],
  ['Þórshöfn', -53335, -104700]
]

function playerMapType ({ serverDetails, server }) {
  return [50, 51].includes(Number(serverDetails?.id ?? server)) ? 'promods' : 'ets'
}

function playerLocation (data) {
  const { x, y, location, serverDetails } = data
  const poi = location?.poi
  if (poi?.country === 'Iceland' && poi.realName) return poi

  // ProMods uses a different projection. Only correct base-map Iceland coordinates.
  const inIceland = serverDetails?.game === 'ETS2' && playerMapType(data) === 'ets' &&
    x >= -80000 && x <= -50000 && y >= -115000 && y <= -90000
  if (!inIceland) {
    return { country: poi?.country || '未知国家', realName: poi?.realName || '未知地点' }
  }

  let nearestCity
  let nearestDistance = Infinity
  for (const [name, cityX, cityY] of ICELAND_CITIES) {
    const distance = Math.hypot(cityX - x, cityY - y)
    if (distance < nearestDistance) {
      nearestCity = name
      nearestDistance = distance
    }
  }
  return { country: 'Iceland', realName: nearestCity }
}

module.exports = {
  playerMapType,
  playerLocation,

  async online (http, tmpId) {
    const url = `${BASE_API}/v3/map/online?playerID=${tmpId}`
    let result = null
    try {
      result = await http.get(url, HEADERS)
    } catch (error) {
      logRequestError('truckyAppApi.online', url, error)
      return {
        error: true
      }
    }

    let data = {
      error: !result || !result.response || result.response.error
    }
    if (!data.error) {
      data.data = result.response
    }

    if (data.error) {
      logRequestError('truckyAppApi.online', url, {
        apiError: result && result.response && result.response.error
      })
    } else {
      logRequestSuccess('truckyAppApi.online', url)
    }

    return data
  },

  async trafficTop (http, serverName) {
    const url = `${BASE_API}/v2/traffic/top?game=ets2&server=${serverName}`
    let result = null
    try {
      result = await http.get(url, HEADERS)
    } catch (error) {
      logRequestError('truckyAppApi.trafficTop', url, error)
      return {
        error: true
      }
    }

    let data = {
      error: !result || !result.response || result.response.length <= 0
    }
    if (!data.error) {
      data.data = result.response
    }

    if (data.error) {
      logRequestError('truckyAppApi.trafficTop', url, {
        responseLength: result && result.response && result.response.length
      })
    } else {
      logRequestSuccess('truckyAppApi.trafficTop', url)
    }

    return data
  }
}
