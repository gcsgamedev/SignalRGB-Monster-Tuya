import QtQuick 2.15
import QtQuick.Controls 2.15
Item {
    anchors.fill: parent
    Column {
        anchors.centerIn: parent
        spacing: 10
        Label { text: 'Monster Tuya - Phase 3'; font.pixelSize: 20 }
        Label { text: 'RGB disabled by default for each device.' }
        Label { text: 'Enable test in the individual device settings.' }
        Label { text: 'Bridge: 127.0.0.1:8765' }
        Label { text: 'Registered controllers: ' + service.controllers.length }
        Repeater {
            model: service.controllers
            delegate: Label { text: model.modelData.obj.name }
        }
    }
}
