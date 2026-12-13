package expo.modules.poconative

import android.content.Context
import android.hardware.ConsumerIrManager
import android.net.ConnectivityManager
import android.net.wifi.WifiManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.Inet4Address
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.Socket
import java.net.SocketTimeoutException
import java.util.Collections
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

class PocoNativeModule : Module() {
  private fun irManager(): ConsumerIrManager? {
    val context = appContext.reactContext ?: return null
    return context.getSystemService(Context.CONSUMER_IR_SERVICE) as? ConsumerIrManager
  }

  override fun definition() = ModuleDefinition {
    Name("PocoNative")

    Function("hasIrEmitter") {
      val manager = irManager() ?: return@Function false
      try {
        manager.hasIrEmitter()
      } catch (_: Exception) {
        false
      }
    }

    Function("getIrCarrierFrequencies") {
      val manager = irManager() ?: return@Function emptyList<Map<String, Int>>()
      try {
        manager.carrierFrequencies.map {
          mapOf("min" to it.minFrequency, "max" to it.maxFrequency)
        }
      } catch (_: Exception) {
        emptyList<Map<String, Int>>()
      }
    }

    Function("transmitIr") { frequency: Int, pattern: List<Int> ->
      val manager = irManager()
        ?: return@Function mapOf(
          "ok" to false,
          "error" to "Este teléfono no expone ConsumerIrManager"
        )
      if (!manager.hasIrEmitter()) {
        return@Function mapOf(
          "ok" to false,
          "error" to "El hardware reporta que no hay emisor IR"
        )
      }
      if (pattern.size < 2 || pattern.size % 2 != 0) {
        return@Function mapOf(
          "ok" to false,
          "error" to "Patrón IR inválido (debe tener pares de duraciones)"
        )
      }
      try {
        manager.transmit(frequency, pattern.toIntArray())
        mapOf("ok" to true)
      } catch (error: Exception) {
        mapOf(
          "ok" to false,
          "error" to (
            error.localizedMessage
              ?: error.message
              ?: error.javaClass.simpleName
            )
        )
      }
    }

    Function("getNetworkInfo") {
      val context = appContext.reactContext ?: return@Function emptyMap<String, Any>()
      try {
        val manager =
          context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val network = manager.activeNetwork ?: return@Function emptyMap<String, Any>()
        val properties = manager.getLinkProperties(network)
          ?: return@Function emptyMap<String, Any>()
        val ipv4 = properties.linkAddresses.firstOrNull {
          it.address is Inet4Address && !it.address.isLoopbackAddress
        }
        val gateway = properties.routes.firstOrNull {
          it.isDefaultRoute && it.gateway is Inet4Address
        }?.gateway?.hostAddress
        mapOf(
          "ip" to (ipv4?.address?.hostAddress ?: ""),
          "prefixLength" to (ipv4?.prefixLength ?: 24),
          "gateway" to (gateway ?: ""),
          "interfaceName" to (properties.interfaceName ?: ""),
          "dns" to properties.dnsServers.mapNotNull { it.hostAddress }
        )
      } catch (_: Exception) {
        emptyMap<String, Any>()
      }
    }

    AsyncFunction("scanIps") { ips: List<String>, ports: List<Int>, timeoutMs: Int, concurrency: Int ->
      val safePorts = ports.distinct().filter { it in 1..65535 }
      if (ips.isEmpty() || safePorts.isEmpty()) {
        return@AsyncFunction emptyList<Map<String, Any>>()
      }
      val workers = concurrency.coerceIn(4, 160)
      val timeout = timeoutMs.coerceIn(80, 5000)
      val pool = Executors.newFixedThreadPool(workers)
      val results = Collections.synchronizedList(mutableListOf<Map<String, Any>>())
      val latch = CountDownLatch(ips.size)
      try {
        ips.distinct().forEach { ip ->
          pool.execute {
            try {
              val open = mutableListOf<Int>()
              for (port in safePorts) {
                try {
                  Socket().use { socket ->
                    socket.connect(InetSocketAddress(ip, port), timeout)
                    open.add(port)
                  }
                } catch (_: Exception) {
                  // Port closed, filtered or host unreachable.
                }
              }
              if (open.isNotEmpty()) {
                results.add(mapOf("ip" to ip, "ports" to open))
              }
            } finally {
              latch.countDown()
            }
          }
        }
        val worstCase =
          (timeout.toLong() * safePorts.size * ips.size / workers) + 15000
        latch.await(worstCase, TimeUnit.MILLISECONDS)
      } finally {
        pool.shutdownNow()
      }
      results.toList()
    }

    AsyncFunction("ssdpDiscover") { timeoutMs: Int ->
      val context = appContext.reactContext
      val wifi =
        context?.applicationContext?.getSystemService(Context.WIFI_SERVICE) as? WifiManager
      var multicastLock: WifiManager.MulticastLock? = null
      var socket: DatagramSocket? = null
      val found = mutableMapOf<String, Map<String, Any>>()
      val deadline = System.currentTimeMillis() + timeoutMs.coerceIn(500, 10000)

      try {
        multicastLock = wifi?.createMulticastLock("poco-control-ssdp")?.apply {
          setReferenceCounted(false)
          acquire()
        }
        val udp = DatagramSocket()
        socket = udp
        udp.soTimeout = 400

        val message =
          "M-SEARCH * HTTP/1.1\r\n" +
            "HOST: 239.255.255.250:1900\r\n" +
            "MAN: \"ssdp:discover\"\r\n" +
            "MX: 2\r\n" +
            "ST: ssdp:all\r\n\r\n"
        val group = InetAddress.getByName("239.255.255.250")
        val payload = message.toByteArray(Charsets.UTF_8)
        // Send twice: UDP is lossy and some routers drop the first multicast.
        repeat(2) {
          udp.send(DatagramPacket(payload, payload.size, group, 1900))
          Thread.sleep(120)
        }

        val buffer = ByteArray(8192)
        while (System.currentTimeMillis() < deadline) {
          val packet = DatagramPacket(buffer, buffer.size)
          try {
            udp.receive(packet)
          } catch (_: SocketTimeoutException) {
            continue
          } catch (_: Exception) {
            break
          }
          val text = String(packet.data, 0, packet.length, Charsets.UTF_8)
          val headers = parseHeaders(text)
          val ip = packet.address.hostAddress ?: continue
          val usn = headers["usn"] ?: headers["location"] ?: "$ip-$ip"
          found[usn] = mapOf(
            "ip" to ip,
            "location" to (headers["location"] ?: ""),
            "server" to (headers["server"] ?: ""),
            "st" to (headers["st"] ?: ""),
            "usn" to (headers["usn"] ?: ""),
            "raw" to text.take(1600)
          )
        }
      } catch (_: Exception) {
        // Discovery is best-effort; TCP scanning still runs on the JS side.
      } finally {
        try {
          socket?.close()
        } catch (_: Exception) {
        }
        try {
          multicastLock?.release()
        } catch (_: Exception) {
        }
      }
      found.values.toList()
    }
  }

  private fun parseHeaders(response: String): Map<String, String> {
    return response.lineSequence()
      .drop(1)
      .mapNotNull { line ->
        val separator = line.indexOf(':')
        if (separator <= 0) {
          null
        } else {
          line.substring(0, separator).trim().lowercase() to
            line.substring(separator + 1).trim()
        }
      }
      .toMap()
  }
}
