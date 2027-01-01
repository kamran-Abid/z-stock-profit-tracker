// GitHub Pages has no Node API. Keep each read/check/write in one transaction.
export async function browserEntries(method, entry, inputs) {
  const db = await new Promise((resolve, reject) => {
    const open = indexedDB.open('z-stock-profit-tracker', 1)
    open.onupgradeneeded = () => {
      open.result.createObjectStore('calculations', {keyPath:'id', autoIncrement:true})
    }
    open.onerror = () => reject(open.error)
    open.onsuccess = () => resolve(open.result)
  })
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('calculations', method === 'GET' ? 'readonly' : 'readwrite')
      const store = tx.objectStore('calculations')
      let result
      tx.oncomplete = () => resolve(result)
      tx.onabort = () => reject(new Error('Browser storage failed. Check available space and site permissions.'))
      if (method === 'GET') {
        const read = store.getAll()
        read.onsuccess = () => {
          result = read.result.sort((a,b) => b.saved.localeCompare(a.saved) || b.id - a.id)
        }
        return
      }
      const saved = new Date().toISOString()
      if (method === 'POST') {
        const add = store.add({saved, inputs})
        add.onsuccess = () => { result = {id:add.result, saved, inputs} }
        return
      }
      const read = store.get(entry.id)
      read.onsuccess = () => {
        if (read.result?.saved !== entry.saved) {
          reject(new Error('This calculation changed or was deleted. Reload to refresh the list.'))
          return
        }
        if (method === 'DELETE') {
          store.delete(entry.id)
        } else {
          result = {id:entry.id, saved, inputs}
          store.put(result)
        }
      }
    })
  } finally {
    db.close()
  }
}
